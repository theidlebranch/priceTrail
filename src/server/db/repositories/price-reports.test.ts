// @vitest-environment node

/**
 * These tests talk to Neon. They skip when DATABASE_URL is missing, which
 * is what CI does. Each database test rolls its transaction back, so a
 * passing run leaves no rows.
 *
 * Local run:
 * node --env-file=.env ./node_modules/vitest/vitest.mjs run src/server/db/repositories/price-reports.test.ts
 */
import { randomUUID } from "node:crypto";
import { eq } from "drizzle-orm";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { PriceReportRefusal, PRICE_REPORTS_PER_HOUR } from "@/core/reports/price-report";
import { createDb } from "@/server/db/client";
import { publishPriceVersion } from "@/server/db/publish-price-version";
import { createCatalogRepository, requireInsertedRow } from "@/server/db/repositories/catalog";
import {
  decidePriceReport,
  filePriceReport,
  findOpenPriceReportTarget,
  listPendingPriceReports,
  listPriceReportsForAccount,
  type PriceReportDb,
} from "@/server/db/repositories/price-reports";
import { observationItems, observations, priceVersions, sources } from "@/server/db/schema";
import { parseDatabaseEnv } from "@/server/env";

const databaseUrl = process.env.DATABASE_URL?.trim() ?? "";
const WHEN = new Date("2026-12-04T15:00:00.000Z");
const LATER = new Date("2026-12-04T16:00:00.000Z");
const FIRST_SEEN = new Date("2026-10-18T23:30:00.000Z");

describe("filePriceReport input checks", () => {
  it("refuses a blank note before it opens a transaction", async () => {
    await expect(
      filePriceReport(untouchedDb(), {
        labSlug: "anthropic",
        modelSlug: "claude-fable",
        priceVersionId: 1,
        note: "   ",
        requestedBy: "google:123",
        requestedAt: WHEN,
      }),
    ).rejects.toThrow(/claim note is empty/);
  });

  it("refuses an account id that is not google or github", async () => {
    await expect(
      filePriceReport(untouchedDb(), {
        labSlug: "anthropic",
        modelSlug: "claude-fable",
        priceVersionId: 1,
        note: "Input looks high.",
        requestedBy: "seed",
        requestedAt: WHEN,
      }),
    ).rejects.toThrow(PriceReportRefusal);
  });
});

describe("decidePriceReport input checks", () => {
  it("refuses a blank note before it opens a transaction", async () => {
    await expect(
      decidePriceReport(untouchedDb(), {
        reportId: 1,
        decision: "decline",
        note: "  ",
        reviewedBy: "google:9",
        reviewedAt: WHEN,
      }),
    ).rejects.toThrow(/review note is empty/);
  });
});

describe.skipIf(databaseUrl.length === 0)("price reports", () => {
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

  it("stores a claim on the open price and refuses a second pending copy", async () => {
    await withRollback(async (tx) => {
      const seeded = await seedOpenPrice(tx);
      const target = await findOpenPriceReportTarget(tx, seeded.labSlug, seeded.modelSlug);
      expect(target).toEqual({ priceVersionId: seeded.priceVersionId, pending: false });

      const inserted = await filePriceReport(tx, {
        labSlug: seeded.labSlug,
        modelSlug: seeded.modelSlug,
        priceVersionId: seeded.priceVersionId,
        note: "  Input is $10, the page says $5. ",
        requestedBy: "google:123",
        requestedAt: WHEN,
      });

      await expect(
        filePriceReport(tx, {
          labSlug: seeded.labSlug,
          modelSlug: seeded.modelSlug,
          priceVersionId: seeded.priceVersionId,
          note: "Same claim again.",
          requestedBy: "github:9",
          requestedAt: LATER,
        }),
      ).rejects.toThrow(/already has a report/);

      expect(await findOpenPriceReportTarget(tx, seeded.labSlug, seeded.modelSlug)).toEqual({
        priceVersionId: seeded.priceVersionId,
        pending: true,
      });
      const pending = await listPendingPriceReports(tx);
      expect(pending.find((row) => row.id === inserted.id)).toMatchObject({
        labName: "Anthropic",
        modelName: "Claude Haiku",
        note: "Input is $10, the page says $5.",
        requestedBy: "google:123",
        status: "pending",
      });
    });
  });

  it("refuses a closed price, a retracted price, and a version from another model", async () => {
    await withRollback(async (tx) => {
      const seeded = await seedOpenPrice(tx);
      const other = await seedOpenPrice(tx);

      await tx
        .update(priceVersions)
        .set({ lastSeenAt: LATER })
        .where(eq(priceVersions.id, seeded.priceVersionId));
      await expect(
        filePriceReport(tx, reportInput(seeded, "Closed.")),
      ).rejects.toThrow(/not the open price/);

      await tx
        .update(priceVersions)
        .set({ lastSeenAt: null, retractedAt: LATER })
        .where(eq(priceVersions.id, seeded.priceVersionId));
      await expect(
        filePriceReport(tx, reportInput(seeded, "Retracted.")),
      ).rejects.toThrow(/not the open price/);

      await expect(
        filePriceReport(tx, {
          ...reportInput(other, "Wrong model."),
          labSlug: seeded.labSlug,
          modelSlug: seeded.modelSlug,
        }),
      ).rejects.toThrow(/not found/);
    });
  });

  it("accepts a report without retracting the price or opening another version", async () => {
    await withRollback(async (tx) => {
      const seeded = await seedOpenPrice(tx);
      const inserted = await filePriceReport(tx, reportInput(seeded, "Looks wrong."));
      const versionsBefore = await tx.select({ id: priceVersions.id }).from(priceVersions);

      await decidePriceReport(tx, {
        reportId: inserted.id,
        decision: "accept",
        note: "We will check the page.",
        reviewedBy: "github:9",
        reviewedAt: LATER,
      });

      expect(sortedIds(await tx.select({ id: priceVersions.id }).from(priceVersions))).toEqual(
        sortedIds(versionsBefore),
      );
      const version = await tx
        .select({ retractedAt: priceVersions.retractedAt, lastSeenAt: priceVersions.lastSeenAt })
        .from(priceVersions)
        .where(eq(priceVersions.id, seeded.priceVersionId));
      expect(version).toEqual([{ retractedAt: null, lastSeenAt: null }]);

      const pending = await listPendingPriceReports(tx);
      expect(pending.some((row) => row.id === inserted.id)).toBe(false);
      const mine = await listPriceReportsForAccount(tx, "google:123");
      expect(mine.find((row) => row.id === inserted.id)).toMatchObject({
        status: "accepted",
        reviewedBy: "github:9",
        reviewNote: "We will check the page.",
      });

      await expect(
        decidePriceReport(tx, {
          reportId: inserted.id,
          decision: "decline",
          note: "Changed my mind.",
          reviewedBy: "github:9",
          reviewedAt: LATER,
        }),
      ).rejects.toThrow(/not waiting/);
    });
  });

  it("declines a report and lets the same open price be reported again", async () => {
    await withRollback(async (tx) => {
      const seeded = await seedOpenPrice(tx);
      const first = await filePriceReport(tx, reportInput(seeded, "First claim."));
      await decidePriceReport(tx, {
        reportId: first.id,
        decision: "decline",
        note: "The page matches.",
        reviewedBy: "google:reviewer",
        reviewedAt: LATER,
      });

      const second = await filePriceReport(tx, {
        ...reportInput(seeded, "Still looks wrong."),
        requestedAt: LATER,
      });
      const pending = await listPendingPriceReports(tx);
      expect(pending.some((row) => row.id === second.id)).toBe(true);
      expect(pending.some((row) => row.id === first.id)).toBe(false);
    });
  });

  it("refuses a sixth report from the same account in one hour", async () => {
    await withRollback(async (tx) => {
      const seeded = await seedOpenPrice(tx);
      const earlier = new Date(WHEN.getTime() - 2 * 60 * 60 * 1000);
      const old = await filePriceReport(tx, { ...reportInput(seeded, "Old claim."), requestedAt: earlier });
      await decidePriceReport(tx, {
        reportId: old.id,
        decision: "decline",
        note: "Stale.",
        reviewedBy: "github:9",
        reviewedAt: LATER,
      });

      for (let index = 0; index < PRICE_REPORTS_PER_HOUR; index += 1) {
        const filed = await filePriceReport(tx, reportInput(seeded, `Claim ${index}.`));
        await decidePriceReport(tx, {
          reportId: filed.id,
          decision: "decline",
          note: "Noted.",
          reviewedBy: "github:9",
          reviewedAt: LATER,
        });
      }

      await expect(filePriceReport(tx, reportInput(seeded, "One more."))).rejects.toThrow(
        /too many reports/,
      );
    });
  });

  async function withRollback(run: (tx: PriceReportDb) => Promise<void>): Promise<void> {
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

function reportInput(
  seeded: { labSlug: string; modelSlug: string; priceVersionId: number },
  note: string,
) {
  return {
    labSlug: seeded.labSlug,
    modelSlug: seeded.modelSlug,
    priceVersionId: seeded.priceVersionId,
    note,
    requestedBy: "google:123",
    requestedAt: WHEN,
  };
}

async function seedOpenPrice(tx: PriceReportDb) {
  const catalog = createCatalogRepository(tx);
  const lab = await catalog.insertLab({ name: "Anthropic", slug: uniqueSlug("lab") });
  const model = await catalog.insertModel({
    labId: lab.id,
    name: "Claude Haiku",
    slug: uniqueSlug("model"),
  });
  const offering = await catalog.insertOffering({
    modelId: model.id,
    platform: "official-api",
    region: "global",
  });
  const sourceRows = await tx
    .insert(sources)
    .values({ url: `https://example.test/pricing/${randomUUID()}`, type: "official" })
    .returning();
  const source = requireInsertedRow(sourceRows, "insert source");
  const observationRows = await tx
    .insert(observations)
    .values({
      sourceId: source.id,
      fetchedAt: FIRST_SEEN,
      contentHash: "test-content",
      rawContent: "test page",
      rawContentHash: "test-raw",
      parsedData: {},
    })
    .returning();
  const observation = requireInsertedRow(observationRows, "insert observation");
  const itemRows = await tx
    .insert(observationItems)
    .values({
      observationId: observation.id,
      offeringId: offering.id,
      reviewStatus: "confirmed",
      reviewedBy: "google:9",
      reviewedAt: FIRST_SEEN,
      reviewNote: "seed",
    })
    .returning();
  const item = requireInsertedRow(itemRows, "insert observation item");
  const published = await publishPriceVersion(tx, {
    observationItemId: item.id,
    components: [{ dimension: "input", unit: "usd_per_1m_tokens", amount: "10" }],
    firstSeenAt: FIRST_SEEN,
  });
  return {
    labSlug: lab.slug,
    modelSlug: model.slug,
    priceVersionId: published.priceVersionId,
  };
}

function untouchedDb(): PriceReportDb {
  return {
    transaction() {
      throw new Error("database opened");
    },
  } as unknown as PriceReportDb;
}

class RolledBack extends Error {
  constructor() {
    super("price report test rolled back");
    this.name = "RolledBack";
  }
}

function uniqueSlug(prefix: string): string {
  return `${prefix}-${randomUUID()}`;
}

function sortedIds(rows: { id: number }[]): number[] {
  return rows.map((row) => row.id).sort((left, right) => left - right);
}
