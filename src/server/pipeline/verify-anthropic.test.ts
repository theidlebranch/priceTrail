// @vitest-environment node

/**
 * These tests talk to Neon. They skip when DATABASE_URL is missing, which
 * is what CI does. Each database test rolls its transaction back, so a
 * passing run leaves no rows.
 *
 * The fetch function is fake. Nothing here calls the live pricing page
 * or archive.org. A test source uses its own URL and lab slug, so it does
 * not collide with the seeded Anthropic rows.
 *
 * Local run:
 * node --env-file=.env ./node_modules/vitest/vitest.mjs run src/server/pipeline/verify-anthropic.test.ts
 */
import { randomUUID } from "node:crypto";
import { readFileSync } from "node:fs";
import path from "node:path";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { asc, eq } from "drizzle-orm";
import { parseAnthropicPricing } from "@/core/pricing/anthropic";
import type { NormalizedPrice } from "@/core/pricing/shape";
import { createDb } from "@/server/db/client";
import { createCatalogRepository, requireInsertedRow } from "@/server/db/repositories/catalog";
import { recordSourceCheck, type EvidenceDb } from "@/server/db/repositories/evidence";
import {
  reviewItems,
  fetchLog,
  labs,
  models,
  observationItems,
  observations,
  priceVersions,
  sources,
} from "@/server/db/schema";
import { parseDatabaseEnv } from "@/server/env";
import { syncOfficialCandidates } from "@/server/pipeline/sync-official-candidates";
import {
  failureNote,
  filedNote,
  requireChangedObservationId,
  verifyOfficialSource,
} from "@/server/pipeline/verify-official-source";
import type { FetchLike, ProviderSource } from "@/server/sources/provider-source";

const databaseUrl = process.env.DATABASE_URL?.trim() ?? "";
const FIRST_SEEN = new Date("2026-06-02T16:00:00.000Z");
const NEXT_SEEN = new Date("2026-06-03T16:00:00.000Z");
const THIRD_SEEN = new Date("2026-06-04T16:00:00.000Z");
const JOB_ID = "spn2-eb689466aaf95d8a0a9e21c7b715f7caf3a5b380";
const TIMESTAMP = "20261019182706";
const KEYS = {
  IA_ACCESS_KEY: "access-key-test",
  IA_SECRET_KEY: "secret-key-test",
};
const fixture = readFileSync(
  path.join(process.cwd(), "tests/fixtures/anthropic-pricing.md"),
  "utf8",
);

describe("verify result checks", () => {
  it("returns the id when the check stored an observation", () => {
    expect(
      requireChangedObservationId({ outcome: "changed", observationId: 4, priceChanges: [] }),
    ).toBe(4);
  });

  it("throws when a changed check has no observation", () => {
    expect(() =>
      requireChangedObservationId({ outcome: "changed", observationId: null, priceChanges: [] }),
    ).toThrow(/observation/);
  });

  it("keeps a real error message and replaces a blank failure", () => {
    expect(failureNote(new Error("HTTP 403"), "download failed")).toBe("HTTP 403");
    expect(failureNote(new Error("   "), "download failed")).toBe("download failed");
    expect(failureNote("boom", "download failed")).toBe("download failed");
  });

  it("throws when a filed check has no note", () => {
    expect(() => filedNote(null)).toThrow(/without a note/);
    expect(() => filedNote("   ")).toThrow(/without a note/);
    expect(filedNote("missing tracked model: example")).toBe("missing tracked model: example");
  });
});

describe.skipIf(databaseUrl.length === 0)("verifyOfficialSource", () => {
  let close: (() => Promise<void>) | undefined;
  let db: ReturnType<typeof createDb>["db"];

  beforeAll(() => {
    const parsed = parseDatabaseEnv({ DATABASE_URL: databaseUrl });
    const opened = createDb(parsed.databaseUrl);
    db = opened.db;
    close = () => opened.close();
  });

  afterAll(async () => {
    await close?.();
  });

  it("throws before any download when the source row is missing", async () => {
    await withEvidence(async (tx) => {
      const pageUrl = uniquePageUrl();
      const network = forbiddenFetch();
      await expect(
        verifyOfficialSource(tx, {
          source: testSource({
            labSlug: uniqueSlug("lab"),
            pageUrl,
            fetchPage: downloadingPage(pageUrl),
          }),
          fetchedAt: FIRST_SEEN,
          fetchImpl: network.fetchImpl,
          env: KEYS,
          now: () => 0,
          sleep: async () => {},
        }),
      ).rejects.toThrow(new RegExp(`source ${escapeRegExp(pageUrl)} does not exist`));
      expect(network.calls()).toBe(0);
    });
  });

  it("throws before any download when the source is inactive", async () => {
    await withEvidence(async (tx) => {
      const planted = await plantSource(tx, { active: false });
      const network = forbiddenFetch();
      await expect(verifyOfficialSource(tx, visit(planted, network.fetchImpl))).rejects.toThrow(
        /inactive/,
      );
      expect(network.calls()).toBe(0);
    });
  });

  it("throws before any download when the source is not an official page", async () => {
    await withEvidence(async (tx) => {
      const planted = await plantSource(tx, { type: "witness" });
      const network = forbiddenFetch();
      await expect(verifyOfficialSource(tx, visit(planted, network.fetchImpl))).rejects.toThrow(
        /not an official page/,
      );
      expect(network.calls()).toBe(0);
    });
  });

  it("records a network failure and does not ask Wayback", async () => {
    await withEvidence(async (tx) => {
      const planted = await plantTracked(tx);
      const network = pageFetch(planted.pageUrl, {
        error: new Error("getaddrinfo ENOTFOUND example.test"),
      });

      const result = await verifyOfficialSource(tx, visit(planted, network.fetchImpl));

      expect(result).toEqual({
        kind: "fetch_error",
        note: "getaddrinfo ENOTFOUND example.test",
        cards: [],
      });
      expect(network.waybackCalls()).toBe(0);
      expect(await observationCount(tx, planted.sourceId)).toBe(0);
      expect(await logsFor(tx, planted.sourceId)).toEqual([
        expect.objectContaining({
          outcome: "fetch_error",
          httpStatus: null,
          observationId: null,
          note: "getaddrinfo ENOTFOUND example.test",
        }),
      ]);
      expect(await priceCount(tx, planted.offeringId)).toBe(0);
    });
  });

  it("records HTTP 403 as a failed download and does not parse the body", async () => {
    await withEvidence(async (tx) => {
      const planted = await plantTracked(tx);
      const network = pageFetch(planted.pageUrl, { status: 403, body: fixture });

      const result = await verifyOfficialSource(tx, visit(planted, network.fetchImpl));

      expect(result.kind).toBe("fetch_error");
      if (result.kind !== "fetch_error") {
        return;
      }
      expect(result.note).toMatch(/HTTP 403/);
      expect(network.waybackCalls()).toBe(0);
      expect(await observationCount(tx, planted.sourceId)).toBe(0);
      const logs = await logsFor(tx, planted.sourceId);
      expect(logs).toHaveLength(1);
      expect(logs[0]).toMatchObject({
        outcome: "fetch_error",
        httpStatus: null,
        observationId: null,
      });
    });
  });

  it("records a download failure when the thrown value is not an Error", async () => {
    await withEvidence(async (tx) => {
      const planted = await plantTracked(tx);
      const network = pageFetch(planted.pageUrl, { body: fixture });
      const source = testSource({
        labSlug: planted.labSlug,
        pageUrl: planted.pageUrl,
        fetchPage: async () => {
          throw "boom";
        },
      });

      const result = await verifyOfficialSource(tx, {
        ...visit(planted, network.fetchImpl),
        source,
      });

      expect(result).toEqual({ kind: "fetch_error", note: "download failed", cards: [] });
      expect(network.waybackCalls()).toBe(0);
      expect(await observationCount(tx, planted.sourceId)).toBe(0);
    });
  });

  it("records a page that is not the pricing table and does not archive it", async () => {
    await withEvidence(async (tx) => {
      const planted = await plantTracked(tx);
      const network = pageFetch(planted.pageUrl, { body: "not a pricing page" });

      const result = await verifyOfficialSource(tx, visit(planted, network.fetchImpl));

      expect(result.kind).toBe("parser_suspect");
      if (result.kind !== "parser_suspect") {
        return;
      }
      expect(result.note).toMatch(/0 matching tables/);
      expect(network.waybackCalls()).toBe(0);
      expect(await observationCount(tx, planted.sourceId)).toBe(0);
      expect(await logsFor(tx, planted.sourceId)).toEqual([
        expect.objectContaining({
          outcome: "parser_suspect",
          httpStatus: 200,
          observationId: null,
        }),
      ]);
    });
  });

  it("stores the page when a tracked model is missing and does not retire it on the first miss", async () => {
    await withEvidence(async (tx) => {
      const planted = await plantTracked(tx, { modelSlug: uniqueSlug("missing-model") });
      const network = pageFetch(planted.pageUrl, { body: fixture, wayback: "success" });
      const source = rowsSource(planted, [officialRow("claude-other", "Claude Other")]);

      const result = await verifyOfficialSource(tx, {
        ...visit(planted, network.fetchImpl),
        source,
      });

      expect(result.kind).toBe("changed");
      expect(await observationCount(tx, planted.sourceId)).toBe(1);
      expect(await candidateRows(tx, planted.sourceId)).toEqual([
        { rawSlug: "claude-other", rawName: "Claude Other", status: "pending_review" },
      ]);
      const model = await tx
        .select({ retiredAt: models.retiredAt })
        .from(models)
        .where(eq(models.slug, planted.modelSlug));
      expect(model[0]?.retiredAt).toBeNull();
    });
  });

  it("opens a gone card after two good visits miss a model that was on the page before", async () => {
    await withEvidence(async (tx) => {
      const planted = await plantTracked(tx, { modelSlug: uniqueSlug("gone-model") });
      const network = pageFetch(planted.pageUrl, { body: fixture, wayback: "success" });
      const onPage = rowsSource(planted, [
        officialRow(planted.modelSlug, "Example Model"),
        officialRow("claude-other", "Claude Other"),
      ]);
      const offPage = rowsSource(planted, [officialRow("claude-other", "Claude Other")]);

      await verifyOfficialSource(tx, {
        ...visit(planted, network.fetchImpl),
        source: onPage,
        fetchedAt: FIRST_SEEN,
      });
      await verifyOfficialSource(tx, {
        ...visit(planted, network.fetchImpl),
        source: offPage,
        fetchedAt: NEXT_SEEN,
      });
      const third = await verifyOfficialSource(tx, {
        ...visit(planted, network.fetchImpl),
        source: offPage,
        fetchedAt: THIRD_SEEN,
      });

      expect(third).toEqual({
        kind: "unchanged",
        cards: [{ kind: "retirement", modelName: "Example Model", modelSlug: planted.modelSlug }],
      });
      const cards = await tx
        .select({
          rawSlug: reviewItems.rawSlug,
          kind: reviewItems.kind,
          hint: reviewItems.hint,
        })
        .from(reviewItems)
        .where(eq(reviewItems.rawSlug, planted.modelSlug));
      expect(cards).toEqual([
        {
          rawSlug: planted.modelSlug,
          kind: "retirement",
          hint: "Missing from two good pricing visits.",
        },
      ]);
    });
  });

  it("does not let a suspect visit count as a miss or open the gone card", async () => {
    await withEvidence(async (tx) => {
      const planted = await plantTracked(tx, { modelSlug: uniqueSlug("gap-model") });
      const network = pageFetch(planted.pageUrl, { body: fixture, wayback: "success" });
      const missing = rowsSource(planted, [officialRow("claude-other", "Claude Other")]);

      await verifyOfficialSource(tx, {
        ...visit(planted, network.fetchImpl),
        source: missing,
        fetchedAt: FIRST_SEEN,
      });
      const failed = testSource({
        labSlug: planted.labSlug,
        pageUrl: planted.pageUrl,
        fetchPage: downloadingPage(planted.pageUrl),
        parse: () => {
          throw new Error("parse failed");
        },
      });
      const suspect = await verifyOfficialSource(tx, {
        ...visit(planted, network.fetchImpl),
        source: failed,
        fetchedAt: NEXT_SEEN,
      });

      expect(suspect.kind).toBe("parser_suspect");
      const cards = await tx
        .select({ kind: reviewItems.kind })
        .from(reviewItems)
        .where(eq(reviewItems.rawSlug, planted.modelSlug));
      expect(cards).toEqual([]);
    });
  });

  it("opens a retirement card from the price note and not a new-model card", async () => {
    await withEvidence(async (tx) => {
      const planted = await plantTracked(tx, { modelSlug: "claude-fable-5.1" });
      const network = pageFetch(planted.pageUrl, { body: fixture, wayback: "success" });
      const source = rowsSource(planted, [
        officialRow(planted.modelSlug, "Claude Fable 5.1"),
        officialRow("claude-old", "Claude Old", "input", "retired"),
        officialRow("claude-kept", "Claude Kept", "input", "limited availability"),
      ]);

      await verifyOfficialSource(tx, {
        ...visit(planted, network.fetchImpl),
        source,
      });

      const cards = await tx
        .select({
          rawSlug: reviewItems.rawSlug,
          kind: reviewItems.kind,
          hint: reviewItems.hint,
        })
        .from(reviewItems)
        .where(eq(reviewItems.sourceId, planted.sourceId))
        .orderBy(asc(reviewItems.rawSlug));
      expect(cards).toEqual([
        { rawSlug: "claude-kept", kind: "untracked_model", hint: null },
        { rawSlug: "claude-old", kind: "retirement", hint: "retired" },
      ]);
    });
  });

  it("does not open a retirement card from a bad visit", async () => {
    await withEvidence(async (tx) => {
      const planted = await plantTracked(tx, { modelSlug: "claude-fable-5.1" });
      await recordSourceCheck(tx, {
        sourceId: planted.sourceId,
        fetchedAt: FIRST_SEEN,
        httpStatus: 200,
        labSlug: planted.labSlug,
        result: {
          kind: "parsed",
          rawContent: "stored page",
          rows: [
            officialRow(planted.modelSlug, "Claude Fable 5.1"),
            officialRow("claude-old", "Claude Old", "input", "retired"),
          ],
          warnings: [],
        },
      });
      const network = pageFetch(planted.pageUrl, { body: "not a pricing page" });

      const result = await verifyOfficialSource(tx, {
        ...visit(planted, network.fetchImpl),
        fetchedAt: NEXT_SEEN,
      });

      expect(result.kind).toBe("parser_suspect");
      expect(await candidateRows(tx, planted.sourceId)).toEqual([]);
    });
  });

  it("opens a retirement card beside an approved new-name card", async () => {
    await withEvidence(async (tx) => {
      const modelSlug = uniqueSlug("added");
      const planted = await plantTracked(tx, { modelSlug });
      await plantCandidate(tx, planted, {
        rawSlug: modelSlug,
        rawName: "Added Model",
        status: "approved",
        kind: "untracked_model",
      });
      const network = pageFetch(planted.pageUrl, { body: fixture, wayback: "success" });
      const source = rowsSource(planted, [officialRow(modelSlug, "Added Model", "input", "retired")]);

      const result = await verifyOfficialSource(tx, {
        ...visit(planted, network.fetchImpl),
        source,
      });

      expect(result.kind).toBe("changed");
      const cards = await tx
        .select({
          rawSlug: reviewItems.rawSlug,
          kind: reviewItems.kind,
          status: reviewItems.status,
          hint: reviewItems.hint,
        })
        .from(reviewItems)
        .where(eq(reviewItems.sourceId, planted.sourceId))
        .orderBy(asc(reviewItems.kind));
      expect(cards).toEqual([
        { rawSlug: modelSlug, kind: "untracked_model", status: "approved", hint: null },
        { rawSlug: modelSlug, kind: "retirement", status: "pending_review", hint: "retired" },
      ]);
    });
  });

  it("turns a pending new-name card into a retirement card", async () => {
    await withEvidence(async (tx) => {
      const pendingSlug = uniqueSlug("soon-retired");
      const planted = await plantTracked(tx);
      await plantCandidate(tx, planted, {
        rawSlug: pendingSlug,
        rawName: "Soon Retired",
        status: "pending_review",
        kind: "untracked_model",
        firstSeenAt: FIRST_SEEN,
      });
      const network = pageFetch(planted.pageUrl, { body: fixture, wayback: "success" });
      const source = rowsSource(planted, [
        officialRow(planted.modelSlug, "Example Model"),
        officialRow(pendingSlug, "Soon Retired", "input", "retired"),
      ]);

      await verifyOfficialSource(tx, {
        ...visit(planted, network.fetchImpl),
        source,
        fetchedAt: NEXT_SEEN,
      });

      const cards = await tx
        .select({
          rawSlug: reviewItems.rawSlug,
          kind: reviewItems.kind,
          status: reviewItems.status,
          hint: reviewItems.hint,
          firstSeenAt: reviewItems.firstSeenAt,
        })
        .from(reviewItems)
        .where(eq(reviewItems.sourceId, planted.sourceId))
        .orderBy(asc(reviewItems.rawSlug));
      expect(cards).toEqual([
        {
          rawSlug: pendingSlug,
          kind: "retirement",
          status: "pending_review",
          hint: "retired",
          firstSeenAt: NEXT_SEEN,
        },
      ]);
    });
  });

  it("opens cards when an unreferenced observation is not a price list", async () => {
    await withEvidence(async (tx) => {
      const planted = await plantTracked(tx);
      await insertObservation(tx, planted.sourceId, {
        fetchedAt: new Date("2026-05-01T00:00:00.000Z"),
        parsedData: { example: "pending-review", modelSlug: planted.modelSlug },
      });
      const network = pageFetch(planted.pageUrl, { body: fixture, wayback: "success" });
      const source = rowsSource(planted, [
        officialRow(planted.modelSlug, "Example Model"),
        officialRow("claude-other", "Claude Other"),
      ]);

      const result = await verifyOfficialSource(tx, {
        ...visit(planted, network.fetchImpl),
        source,
      });

      expect(result.kind).toBe("changed");
      expect(await candidateRows(tx, planted.sourceId)).toEqual([
        { rawSlug: "claude-other", rawName: "Claude Other", status: "pending_review" },
      ]);
    });
  });

  it("does not abort a failed visit when the newest observation is not a price list", async () => {
    await withEvidence(async (tx) => {
      const planted = await plantTracked(tx);
      await insertObservation(tx, planted.sourceId, {
        fetchedAt: new Date("2026-05-01T00:00:00.000Z"),
        parsedData: { example: "pending-review", modelSlug: planted.modelSlug },
      });
      const network = pageFetch(planted.pageUrl, {
        error: new Error("getaddrinfo ENOTFOUND example.test"),
      });

      const result = await verifyOfficialSource(tx, visit(planted, network.fetchImpl));

      expect(result.kind).toBe("fetch_error");
    });
  });

  it("throws when a logged visit points at an observation that is not a price list", async () => {
    await withEvidence(async (tx) => {
      const planted = await plantTracked(tx);
      const validId = await insertObservation(tx, planted.sourceId, {
        fetchedAt: FIRST_SEEN,
        parsedData: {
          rows: [officialRow(planted.modelSlug, "Example Model")],
          warnings: [],
        },
      });
      const badId = await insertObservation(tx, planted.sourceId, {
        fetchedAt: NEXT_SEEN,
        parsedData: { example: "pending-review", modelSlug: planted.modelSlug },
      });
      await tx.insert(fetchLog).values([
        {
          sourceId: planted.sourceId,
          fetchedAt: FIRST_SEEN,
          httpStatus: 200,
          outcome: "changed",
          observationId: validId,
        },
        {
          sourceId: planted.sourceId,
          fetchedAt: NEXT_SEEN,
          httpStatus: 200,
          outcome: "changed",
          observationId: badId,
        },
      ]);

      await expect(
        syncOfficialCandidates(tx, { sourceId: planted.sourceId, labSlug: planted.labSlug }),
      ).rejects.toThrow(new RegExp(`observation ${badId} is not a parsed price list`));
    });
  });

  it("lets an unreadable amount throw and does not archive the page", async () => {
    await withEvidence(async (tx) => {
      const planted = await plantTracked(tx);
      const network = pageFetch(planted.pageUrl, { body: fixture });
      const source = testSource({
        labSlug: planted.labSlug,
        pageUrl: planted.pageUrl,
        fetchPage: downloadingPage(planted.pageUrl),
        parse: () => ({
          rows: [badAmountRow(planted.modelSlug)],
          warnings: [],
        }),
      });

      await expect(
        verifyOfficialSource(tx, {
          ...visit(planted, network.fetchImpl),
          source,
        }),
      ).rejects.toThrow(/unreadable price amount/);
      expect(network.waybackCalls()).toBe(0);
      expect(await observationCount(tx, planted.sourceId)).toBe(0);
    });
  });

  it("stores a new page, archives it, and does not open a price", async () => {
    await withEvidence(async (tx) => {
      const planted = await plantTracked(tx, { modelSlug: "claude-fable-5.1" });
      const network = pageFetch(planted.pageUrl, { body: fixture, wayback: "success" });
      const before = await priceCount(tx, planted.offeringId);

      const result = await verifyOfficialSource(tx, visit(planted, network.fetchImpl));

      expect(result.kind).toBe("changed");
      if (result.kind !== "changed") {
        return;
      }
      expect(result.archive).toEqual({
        kind: "archived",
        permalink: waybackPermalink(planted.pageUrl),
      });
      expect(network.waybackCalls()).toBe(2);
      expect(await priceCount(tx, planted.offeringId)).toBe(before);

      const stored = await tx
        .select()
        .from(observations)
        .where(eq(observations.sourceId, planted.sourceId));
      expect(stored).toHaveLength(1);
      expect(stored[0]).toMatchObject({
        id: result.observationId,
        rawContent: fixture,
        archiveUrl: waybackPermalink(planted.pageUrl),
        archiveStatus: "archived",
      });

      const items = await tx
        .select()
        .from(observationItems)
        .where(eq(observationItems.observationId, result.observationId));
      expect(items).toEqual([
        expect.objectContaining({
          offeringId: planted.offeringId,
          reviewStatus: "needs_review",
          groundingResult: null,
        }),
      ]);
    });
  });

  it("cards every untracked model on a new page and skips the tracked one", async () => {
    await withEvidence(async (tx) => {
      const planted = await plantTracked(tx, { modelSlug: "claude-fable-5.1" });
      const network = pageFetch(planted.pageUrl, { body: fixture, wayback: "success" });
      const source = testSource({
        labSlug: planted.labSlug,
        pageUrl: planted.pageUrl,
        fetchPage: downloadingPage(planted.pageUrl),
        parse: () => ({
          rows: [
            officialRow("claude-fable-5.1", "Claude Fable 5.1"),
            officialRow("claude-haiku-4.5", "Claude Haiku 4.5"),
            officialRow("claude-sonnet-4.5", "Claude Sonnet 4.5", "output"),
            officialRow("claude-sonnet-4.5", "Claude Sonnet 4.5", "input"),
          ],
          warnings: [],
        }),
      });

      const result = await verifyOfficialSource(tx, {
        ...visit(planted, network.fetchImpl),
        source,
      });

      expect(result.kind).toBe("changed");
      expect(await candidateRows(tx, planted.sourceId)).toEqual([
        { rawSlug: "claude-haiku-4.5", rawName: "Claude Haiku 4.5", status: "pending_review" },
        { rawSlug: "claude-sonnet-4.5", rawName: "Claude Sonnet 4.5", status: "pending_review" },
      ]);
    });
  });

  it("does not open a second card when the same page is unchanged", async () => {
    await withEvidence(async (tx) => {
      const planted = await plantTracked(tx, { modelSlug: "claude-fable-5.1" });
      const network = pageFetch(planted.pageUrl, { body: fixture, wayback: "success" });
      const source = testSource({
        labSlug: planted.labSlug,
        pageUrl: planted.pageUrl,
        fetchPage: downloadingPage(planted.pageUrl),
        parse: () => ({
          rows: [
            officialRow("claude-fable-5.1", "Claude Fable 5.1"),
            officialRow("claude-haiku-4.5", "Claude Haiku 4.5"),
          ],
          warnings: [],
        }),
      });

      await verifyOfficialSource(tx, {
        ...visit(planted, network.fetchImpl),
        source,
        fetchedAt: FIRST_SEEN,
      });
      const second = await verifyOfficialSource(tx, {
        ...visit(planted, network.fetchImpl),
        source,
        fetchedAt: NEXT_SEEN,
      });

      expect(second).toEqual({ kind: "unchanged", cards: [] });
      expect(await candidateRows(tx, planted.sourceId)).toEqual([
        { rawSlug: "claude-haiku-4.5", rawName: "Claude Haiku 4.5", status: "pending_review" },
      ]);
    });
  });

  it("does not card a model from a suspect parse when no good snapshot exists", async () => {
    await withEvidence(async (tx) => {
      const planted = await plantTracked(tx);
      const network = pageFetch(planted.pageUrl, { body: "not a pricing page" });

      const result = await verifyOfficialSource(tx, visit(planted, network.fetchImpl));

      expect(result.kind).toBe("parser_suspect");
      expect(await candidateRows(tx, planted.sourceId)).toEqual([]);
    });
  });

  it("keeps the stored cards when a later parse fails", async () => {
    await withEvidence(async (tx) => {
      const planted = await plantTracked(tx, { modelSlug: "claude-fable-5.1" });
      const network = pageFetch(planted.pageUrl, { body: fixture, wayback: "success" });
      const good = testSource({
        labSlug: planted.labSlug,
        pageUrl: planted.pageUrl,
        fetchPage: downloadingPage(planted.pageUrl),
        parse: () => ({
          rows: [
            officialRow("claude-fable-5.1", "Claude Fable 5.1"),
            officialRow("claude-haiku-4.5", "Claude Haiku 4.5"),
          ],
          warnings: [],
        }),
      });
      await verifyOfficialSource(tx, {
        ...visit(planted, network.fetchImpl),
        source: good,
        fetchedAt: FIRST_SEEN,
      });

      const failed = testSource({
        labSlug: planted.labSlug,
        pageUrl: planted.pageUrl,
        fetchPage: downloadingPage(planted.pageUrl),
        parse: () => {
          throw new Error("0 matching tables");
        },
      });
      const result = await verifyOfficialSource(tx, {
        ...visit(planted, network.fetchImpl),
        source: failed,
        fetchedAt: NEXT_SEEN,
      });

      expect(result.kind).toBe("parser_suspect");
      expect(await candidateRows(tx, planted.sourceId)).toEqual([
        { rawSlug: "claude-haiku-4.5", rawName: "Claude Haiku 4.5", status: "pending_review" },
      ]);
    });
  });

  it("does not ask Wayback again when the parsed page is unchanged", async () => {
    await withEvidence(async (tx) => {
      const planted = await plantTracked(tx, { modelSlug: "claude-fable-5.1" });
      const network = pageFetch(planted.pageUrl, { body: fixture, wayback: "success" });
      const first = await verifyOfficialSource(tx, {
        ...visit(planted, network.fetchImpl),
        fetchedAt: FIRST_SEEN,
      });
      expect(first.kind).toBe("changed");
      const waybackAfterFirst = network.waybackCalls();

      const second = await verifyOfficialSource(tx, {
        ...visit(planted, network.fetchImpl),
        fetchedAt: NEXT_SEEN,
      });

      expect(second).toEqual({ kind: "unchanged", cards: [] });
      expect(network.waybackCalls()).toBe(waybackAfterFirst);
      expect(await observationCount(tx, planted.sourceId)).toBe(1);
    });
  });

  it("keeps the snapshot when Wayback fails and does not throw", async () => {
    await withEvidence(async (tx) => {
      const planted = await plantTracked(tx, { modelSlug: "claude-fable-5.1" });
      const network = pageFetch(planted.pageUrl, { body: fixture, wayback: "error" });

      const result = await verifyOfficialSource(tx, visit(planted, network.fetchImpl));

      expect(result.kind).toBe("changed");
      if (result.kind !== "changed") {
        return;
      }
      expect(result.archive.kind).toBe("failed");
      const stored = await tx
        .select()
        .from(observations)
        .where(eq(observations.id, result.observationId));
      expect(stored[0]).toMatchObject({
        rawContent: fixture,
        archiveUrl: null,
        archiveStatus: "failed",
      });
      expect(await priceCount(tx, planted.offeringId)).toBe(0);
    });
  });

  it("leaves the snapshot pending when the Internet Archive keys are missing", async () => {
    await withEvidence(async (tx) => {
      const planted = await plantTracked(tx, { modelSlug: "claude-fable-5.1" });
      const network = pageFetch(planted.pageUrl, { body: fixture, wayback: "success" });

      await expect(
        verifyOfficialSource(tx, {
          ...visit(planted, network.fetchImpl),
          env: {},
        }),
      ).rejects.toThrow(/IA_ACCESS_KEY/);

      expect(network.waybackCalls()).toBe(0);
      const stored = await tx
        .select()
        .from(observations)
        .where(eq(observations.sourceId, planted.sourceId));
      expect(stored).toHaveLength(1);
      expect(stored[0]).toMatchObject({
        archiveUrl: null,
        archiveStatus: "pending",
      });
    });
  });

  async function withEvidence(run: (tx: EvidenceDb) => Promise<void>): Promise<void> {
    try {
      await db.transaction(async (tx) => {
        await run(tx);
        throw new RolledBack();
      });
    } catch (error) {
      if (error instanceof RolledBack) {
        return;
      }
      throw error;
    }
  }
});

class RolledBack extends Error {
  constructor() {
    super("verify test rolled back");
    this.name = "RolledBack";
  }
}

type PlantedSource = {
  sourceId: number;
  pageUrl: string;
  labSlug: string;
};

type PlantedTracked = PlantedSource & {
  modelSlug: string;
  offeringId: number;
};

async function plantCandidate(
  tx: EvidenceDb,
  planted: PlantedTracked,
  input: {
    rawSlug: string;
    rawName: string;
    status: "pending_review" | "approved" | "rejected";
    kind: "untracked_model" | "retirement";
    firstSeenAt?: Date;
  },
): Promise<void> {
  const labRows = await tx
    .select({ id: labs.id })
    .from(labs)
    .where(eq(labs.slug, planted.labSlug))
    .limit(1);
  const lab = labRows[0];
  if (lab === undefined) {
    throw new Error(`lab ${planted.labSlug} is missing`);
  }
  requireInsertedRow(
    await tx
      .insert(reviewItems)
      .values({
        labId: lab.id,
        rawName: input.rawName,
        rawSlug: input.rawSlug,
        sourceId: planted.sourceId,
        firstSeenAt: input.firstSeenAt ?? FIRST_SEEN,
        status: input.status,
        kind: input.kind,
      })
      .returning({ id: reviewItems.id }),
    "insert candidate",
  );
}

async function insertObservation(
  tx: EvidenceDb,
  sourceId: number,
  input: { fetchedAt: Date; parsedData: unknown },
): Promise<number> {
  const rawContent = JSON.stringify(input.parsedData);
  const hash = randomUUID();
  const row = requireInsertedRow(
    await tx
      .insert(observations)
      .values({
        sourceId,
        fetchedAt: input.fetchedAt,
        contentHash: hash,
        rawContent,
        rawContentHash: `${hash}-raw`,
        parsedData: input.parsedData,
      })
      .returning({ id: observations.id }),
    "insert observation",
  );
  return row.id;
}

async function plantSource(
  tx: EvidenceDb,
  options: { active?: boolean; type?: "official" | "witness" } = {},
): Promise<PlantedSource> {
  const pageUrl = uniquePageUrl();
  const source = requireInsertedRow(
    await tx
      .insert(sources)
      .values({
        url: pageUrl,
        type: options.type ?? "official",
        active: options.active ?? true,
      })
      .returning(),
    "insert source",
  );
  return { sourceId: source.id, pageUrl, labSlug: uniqueSlug("lab") };
}

async function plantTracked(
  tx: EvidenceDb,
  options: { modelSlug?: string } = {},
): Promise<PlantedTracked> {
  const catalog = createCatalogRepository(tx);
  const labSlug = uniqueSlug("lab");
  const modelSlug = options.modelSlug ?? "claude-fable-5.1";
  const lab = await catalog.insertLab({ name: "Example Lab", slug: labSlug });
  const model = await catalog.insertModel({
    labId: lab.id,
    name: "Example Model",
    slug: modelSlug,
  });
  const offering = await catalog.insertOffering({
    modelId: model.id,
    platform: "official-api",
  });
  const pageUrl = uniquePageUrl();
  const source = requireInsertedRow(
    await tx
      .insert(sources)
      .values({ url: pageUrl, type: "official" })
      .returning(),
    "insert source",
  );
  return {
    sourceId: source.id,
    pageUrl,
    labSlug,
    modelSlug,
    offeringId: offering.id,
  };
}

function officialRow(
  modelSlug: string,
  modelName: string,
  dimension: NormalizedPrice["dimension"] = "input",
  note?: string,
): NormalizedPrice {
  return {
    provider: "anthropic",
    modelName,
    modelSlug,
    dimension,
    usdPer1M: "1",
    source: "official",
    ...(note === undefined ? {} : { note }),
  };
}

function rowsSource(planted: PlantedTracked, rows: NormalizedPrice[]): ProviderSource {
  return testSource({
    labSlug: planted.labSlug,
    pageUrl: planted.pageUrl,
    fetchPage: downloadingPage(planted.pageUrl),
    parse: () => ({ rows, warnings: [] }),
  });
}

async function candidateRows(tx: EvidenceDb, sourceId: number) {
  return tx
    .select({
      rawSlug: reviewItems.rawSlug,
      rawName: reviewItems.rawName,
      status: reviewItems.status,
    })
    .from(reviewItems)
    .where(eq(reviewItems.sourceId, sourceId))
    .orderBy(asc(reviewItems.rawSlug));
}

function visit(planted: PlantedSource, fetchImpl: FetchLike): Parameters<typeof verifyOfficialSource>[1] {
  return {
    source: testSource({
      labSlug: planted.labSlug,
      pageUrl: planted.pageUrl,
      fetchPage: downloadingPage(planted.pageUrl),
      parse: parseAnthropicPricing,
    }),
    fetchedAt: FIRST_SEEN,
    fetchImpl,
    env: KEYS,
    now: () => 0,
    sleep: async () => {},
  };
}

function testSource(input: {
  labSlug: string;
  pageUrl: string;
  fetchPage: ProviderSource["fetchPage"];
  parse?: ProviderSource["parse"];
}): ProviderSource {
  return {
    lab: input.labSlug,
    url: input.pageUrl,
    fetchPage: input.fetchPage,
    parse: input.parse ?? parseAnthropicPricing,
  };
}

function downloadingPage(pageUrl: string): ProviderSource["fetchPage"] {
  return async (fetchImpl) => {
    const response = await fetchImpl(pageUrl);
    if (!response.ok) {
      throw new Error(`pricing page fetch failed: HTTP ${response.status} for ${pageUrl}`);
    }
    const rawContent = await response.text();
    if (rawContent.trim() === "") {
      throw new Error(`pricing page was empty: ${pageUrl}`);
    }
    return { url: pageUrl, httpStatus: response.status, rawContent };
  };
}

function forbiddenFetch(): { fetchImpl: FetchLike; calls: () => number } {
  let calls = 0;
  return {
    calls: () => calls,
    fetchImpl: async () => {
      calls += 1;
      throw new Error("fetch should not be called");
    },
  };
}

function pageFetch(
  pageUrl: string,
  input: {
    status?: number;
    body?: string;
    error?: Error;
    wayback?: "success" | "error";
  },
): { fetchImpl: FetchLike; waybackCalls: () => number } {
  let waybackCalls = 0;
  let waybackStep = 0;
  const fetchImpl: FetchLike = async (url) => {
    if (url.startsWith("https://web.archive.org/")) {
      waybackCalls += 1;
      // A stuck poll would spin until the test timeout, because the fake
      // clock never moves. Two calls are a submit and one status check.
      if (waybackCalls > 4) {
        throw new Error(`wayback loop at step ${waybackStep} for ${url}`);
      }
      if (waybackStep === 0) {
        waybackStep += 1;
        return jsonResponse(200, { url: pageUrl, job_id: JOB_ID });
      }
      if (input.wayback === "error") {
        return jsonResponse(200, {
          status: "error",
          message: "Couldn't resolve host",
          job_id: JOB_ID,
        });
      }
      return jsonResponse(200, {
        status: "success",
        job_id: JOB_ID,
        timestamp: TIMESTAMP,
        original_url: pageUrl,
      });
    }
    if (url !== pageUrl) {
      throw new Error(`unexpected url ${url}`);
    }
    if (input.error) {
      throw input.error;
    }
    return new Response(input.body ?? "", { status: input.status ?? 200 });
  };
  return { fetchImpl, waybackCalls: () => waybackCalls };
}

function jsonResponse(status: number, body: unknown): Response {
  return new Response(JSON.stringify(body), { status });
}

function waybackPermalink(pageUrl: string): string {
  return `https://web.archive.org/web/${TIMESTAMP}/${pageUrl}`;
}

function badAmountRow(modelSlug: string): NormalizedPrice {
  return {
    provider: "anthropic",
    modelName: "Example Model",
    modelSlug,
    dimension: "input",
    usdPer1M: "nope",
    source: "official",
  };
}

async function logsFor(tx: EvidenceDb, sourceId: number) {
  return tx
    .select()
    .from(fetchLog)
    .where(eq(fetchLog.sourceId, sourceId))
    .orderBy(asc(fetchLog.id));
}

async function observationCount(tx: EvidenceDb, sourceId: number): Promise<number> {
  const rows = await tx
    .select({ id: observations.id })
    .from(observations)
    .where(eq(observations.sourceId, sourceId));
  return rows.length;
}

async function priceCount(tx: EvidenceDb, offeringId: number): Promise<number> {
  const rows = await tx
    .select({ id: priceVersions.id })
    .from(priceVersions)
    .where(eq(priceVersions.offeringId, offeringId));
  return rows.length;
}

function uniqueSlug(prefix: string): string {
  return `${prefix}-${randomUUID()}`;
}

function uniquePageUrl(): string {
  return `https://example.test/pricing/${uniqueSlug("page")}`;
}

function escapeRegExp(value: string): string {
  return value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}
