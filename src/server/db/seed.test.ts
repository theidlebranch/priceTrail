// @vitest-environment node

/**
 * The checker tests do not open a database. A wrong list must throw before
 * any insert. The Neon tests skip when TEST_DATABASE_URL is missing, which
 * is what CI does. They roll the transaction back, so a passing run leaves
 * no rows. Each publish is several round trips, so those tests allow 30
 * seconds.
 *
 * Point TEST_DATABASE_URL at a schema-only Neon branch. Do not reuse
 * DATABASE_URL after pnpm seed. That database already has the anthropic
 * and openai labs, and runSeed refuses to seed again.
 *
 * Local run:
 * node --env-file=.env ./node_modules/vitest/vitest.mjs run src/server/db/seed.test.ts
 */
import { createHash } from "node:crypto";
import { readFileSync } from "node:fs";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { eq, inArray } from "drizzle-orm";
import { parseAnthropicPricing } from "@/core/pricing/anthropic";
import { parseOpenAiPricing } from "@/core/pricing/openai";
import { pricePrecisionLabel } from "@/core/pricing/precision";
import { createDb } from "@/server/db/client";
import {
  fetchLog,
  labs,
  models,
  observationItems,
  observations,
  offerings,
  priceComponents,
  priceVersions,
  sources,
} from "@/server/db/schema";
import { SEED_LABS, type SeedModelSpec } from "@/server/db/seed-data";
import {
  assertSeedMatchesRows,
  loadSeedPlan,
  plantSeedPendingExample,
  redactDatabaseUrl,
  redactSecrets,
  runSeed,
  type SeedPlanEntry,
} from "@/server/db/seed";
import { parseDatabaseEnv } from "@/server/env";

const testDatabaseUrl = process.env.TEST_DATABASE_URL?.trim() ?? "";

describe("hand-checked seed list", () => {
  it("matches the parsers for the six current models", () => {
    const plan = loadSeedPlan();

    expect(plan.map((entry) => entry.lab.slug)).toEqual(["anthropic", "openai"]);
    expect(plan.find((entry) => entry.lab.slug === "anthropic")?.lab.firstSeenAt).toEqual(
      new Date("2026-10-18T00:00:00.000Z"),
    );
    expect(plan.find((entry) => entry.lab.slug === "openai")?.lab.firstSeenAt).toEqual(
      new Date("2026-11-05T00:00:00.000Z"),
    );
    expect(slugs(plan)).toEqual([
      "claude-fable-5.1",
      "claude-mythos-5.1",
      "gpt-6-astra",
      "gpt-6.1-sol",
      "gpt-6-luna",
      "gpt-6-sol",
    ]);

    expect(model(plan, "claude-fable-5.1")).toMatchObject({
      name: "Claude Fable 5.1",
      components: [
        { dimension: "input", amount: "10" },
        { dimension: "cache_write_5m", amount: "12.5" },
        { dimension: "cache_write_1h", amount: "20" },
        { dimension: "cache_read", amount: "0.25" },
        { dimension: "output", amount: "50" },
      ],
    });
    expect(model(plan, "claude-mythos-5.1").components).toEqual(
      model(plan, "claude-fable-5.1").components,
    );
    const short = { promptTokensAtMost: 272000 };
    const long = { promptTokensOver: 272000 };
    expect(model(plan, "gpt-6-astra").components).toEqual([
      { dimension: "input", amount: "10", condition: short },
      { dimension: "cache_read", amount: "1", condition: short },
      { dimension: "cache_write_30m", amount: "12.5", condition: short },
      { dimension: "cache_write_12h", amount: "25", condition: short },
      { dimension: "output", amount: "50", condition: short },
      { dimension: "input", amount: "20", condition: long },
      { dimension: "cache_read", amount: "2", condition: long },
      { dimension: "cache_write_30m", amount: "25", condition: long },
      { dimension: "cache_write_12h", amount: "50", condition: long },
      { dimension: "output", amount: "75", condition: long },
    ]);
    expect(model(plan, "gpt-6.1-sol").components).toEqual([
      { dimension: "input", amount: "2", condition: short },
      { dimension: "cache_read", amount: "0.1", condition: short },
      { dimension: "cache_write_30m", amount: "2.5", condition: short },
      { dimension: "cache_write_12h", amount: "5", condition: short },
      { dimension: "output", amount: "10", condition: short },
      { dimension: "input", amount: "4", condition: long },
      { dimension: "cache_read", amount: "0.2", condition: long },
      { dimension: "cache_write_30m", amount: "5", condition: long },
      { dimension: "cache_write_12h", amount: "10", condition: long },
      { dimension: "output", amount: "15", condition: long },
    ]);
    expect(model(plan, "gpt-6-luna").components).toEqual([
      { dimension: "input", amount: "0.1", condition: short },
      { dimension: "cache_read", amount: "0.01", condition: short },
      { dimension: "cache_write_30m", amount: "0.125", condition: short },
      { dimension: "cache_write_12h", amount: "0.25", condition: short },
      { dimension: "output", amount: "0.5", condition: short },
      { dimension: "input", amount: "0.2", condition: long },
      { dimension: "cache_read", amount: "0.02", condition: long },
      { dimension: "cache_write_30m", amount: "0.25", condition: long },
      { dimension: "cache_write_12h", amount: "0.5", condition: long },
      { dimension: "output", amount: "0.75", condition: long },
    ]);
    expect(model(plan, "gpt-6-sol").components).toEqual([
      { dimension: "input", amount: "2", condition: short },
      { dimension: "cache_read", amount: "0.2", condition: short },
      { dimension: "cache_write_30m", amount: "2.5", condition: short },
      { dimension: "cache_write_12h", amount: "5", condition: short },
      { dimension: "output", amount: "10", condition: short },
      { dimension: "input", amount: "4", condition: long },
      { dimension: "cache_read", amount: "0.4", condition: long },
      { dimension: "cache_write_30m", amount: "5", condition: long },
      { dimension: "cache_write_12h", amount: "10", condition: long },
      { dimension: "output", amount: "15", condition: long },
    ]);

    const openai = plan.find((entry) => entry.lab.slug === "openai");
    const astraRows = openai?.parsedData.rows.filter((row) => row.modelSlug === "gpt-6-astra") ?? [];
    expect(openai?.parsedData.warnings.some((warning) => /needs_threshold/.test(warning))).toBe(
      false,
    );
    expect(
      astraRows.some(
        (row) => row.usdPer1M === "20" && row.condition?.promptTokensOver === 272000,
      ),
    ).toBe(true);
    expect(astraRows.some((row) => row.condition?.promptTokensAtMost === 272000)).toBe(true);
    expect(astraRows.some((row) => row.condition === undefined || row.condition?.longContext === true)).toBe(
      false,
    );
  });

  it("throws when a hand-checked amount disagrees with the parser", () => {
    const anthropic = SEED_LABS.find((lab) => lab.slug === "anthropic");
    if (anthropic === undefined) {
      throw new Error("anthropic lab missing from the seed list");
    }
    const fable = anthropic.models.find((item) => item.slug === "claude-fable-5.1");
    if (fable === undefined) {
      throw new Error("claude-fable-5.1 missing from the seed list");
    }

    const broken: SeedModelSpec = {
      slug: fable.slug,
      components: fable.components.map((component) =>
        component.dimension === "input" ? { ...component, amount: "11" } : component,
      ),
    };

    expect(() => assertSeedMatchesRows([broken], rowsFor("anthropic"))).toThrow(
      /claude-fable-5.1 does not match/,
    );
  });

  it("throws when the list includes a retired model", () => {
    const retired: SeedModelSpec = {
      slug: "claude-opus-4.1",
      components: [{ dimension: "input", amount: "15" }],
    };

    expect(() => assertSeedMatchesRows([retired], rowsFor("anthropic"))).toThrow(/retired/);
  });

  it("throws when the list includes a long-context amount the parser did not emit", () => {
    const openai = SEED_LABS.find((lab) => lab.slug === "openai");
    const astra = openai?.models.find((item) => item.slug === "gpt-6-astra");
    if (astra === undefined) {
      throw new Error("gpt-6-astra missing from the seed list");
    }

    const withLongContext: SeedModelSpec = {
      slug: astra.slug,
      components: [...astra.components, { dimension: "input", amount: "20" }],
    };

    expect(() => assertSeedMatchesRows([withLongContext], rowsFor("openai"))).toThrow(
      /gpt-6-astra does not match/,
    );
  });

  it("throws when the same model is listed twice", () => {
    const anthropic = SEED_LABS.find((lab) => lab.slug === "anthropic");
    const fable = anthropic?.models.find((item) => item.slug === "claude-fable-5.1");
    if (fable === undefined) {
      throw new Error("claude-fable-5.1 missing from the seed list");
    }

    expect(() => assertSeedMatchesRows([fable, fable], rowsFor("anthropic"))).toThrow(
      /listed twice/,
    );
  });

  it("throws when the list omits a token tier the parser emitted", () => {
    expect(() =>
      assertSeedMatchesRows([{ slug: "example", components: [{ dimension: "input", amount: "1" }] }], [
        {
          provider: "openai",
          modelName: "example",
          modelSlug: "example",
          dimension: "input",
          usdPer1M: "1",
          condition: { promptTokensUnder: 272000 },
          source: "official",
        },
      ]),
    ).toThrow(/example does not match/);
  });

  it("throws when a listed model has a dated price", () => {
    expect(() =>
      assertSeedMatchesRows([{ slug: "example", components: [{ dimension: "input", amount: "1" }] }], [
        {
          provider: "openai",
          modelName: "example",
          modelSlug: "example",
          dimension: "input",
          usdPer1M: "1",
          validFrom: "2026-12-01",
          source: "official",
        },
      ]),
    ).toThrow(/not a single current price/);
  });
});

describe("redactDatabaseUrl", () => {
  it("hides a postgres URL and leaves the rest of the message", () => {
    const message = "connect failed: postgresql://user:secret@db.example/price_trail extra";

    expect(redactDatabaseUrl(message)).toBe("connect failed: postgresql://[redacted] extra");
    expect(redactDatabaseUrl(message)).not.toContain("secret");
  });
});

describe("redactSecrets", () => {
  it("hides a database URL and an API key without hiding the rest", () => {
    const key = "sk-test-key-value";
    const message = `failed postgresql://user:secret@db.example/price Authorization: Bearer ${key}`;

    const redacted = redactSecrets(message, [key]);

    expect(redacted).toBe("failed postgresql://[redacted] Authorization: Bearer [redacted]");
    expect(redacted).not.toContain(key);
    expect(redacted).not.toContain("secret@");
  });
});

describe.skipIf(testDatabaseUrl.length === 0)("runSeed", () => {
  let close: (() => Promise<void>) | undefined;
  let db: ReturnType<typeof createDb>["db"];

  beforeAll(async () => {
    const parsed = parseDatabaseEnv({ DATABASE_URL: testDatabaseUrl });
    const opened = createDb(parsed.databaseUrl);
    db = opened.db;
    close = () => opened.close();

    const existing = await db
      .select({ slug: labs.slug })
      .from(labs)
      .where(inArray(labs.slug, ["anthropic", "openai"]));
    if (existing.length > 0) {
      throw new Error(
        "TEST_DATABASE_URL already has a seed lab. Use a schema-only branch, not the database pnpm seed writes to.",
      );
    }
  });

  afterAll(async () => {
    await close?.();
  });

  it("publishes one current price for each of the six models", async () => {
    await withSeed(async (tx) => {
      const plan = loadSeedPlan();
      const result = await runSeed(tx);

      expect(result).toEqual({ labs: 2, models: 6, offerings: 6, priceVersions: 6 });

      const labRows = await tx.select().from(labs).where(inArray(labs.slug, ["anthropic", "openai"]));
      expect(labRows.map((lab) => lab.slug).sort()).toEqual(["anthropic", "openai"]);

      const modelRows = await tx
        .select()
        .from(models)
        .where(inArray(models.labId, labRows.map((lab) => lab.id)));
      expect(modelRows.map((model) => model.slug).sort()).toEqual([...slugs(plan)].sort());

      const offeringRows = await tx
        .select()
        .from(offerings)
        .where(inArray(offerings.modelId, modelRows.map((model) => model.id)));
      expect(offeringRows).toHaveLength(6);
      expect(offeringRows.every((offering) => offering.platform === "official-api")).toBe(true);
      expect(offeringRows.every((offering) => offering.region === "global")).toBe(true);

      const sourceRows = await tx
        .select()
        .from(sources)
        .where(inArray(sources.url, plan.map((entry) => entry.lab.sourceUrl)));
      expect(sourceRows).toHaveLength(2);
      expect(sourceRows.every((source) => source.type === "official" && source.lastCheckedAt === null)).toBe(
        true,
      );

      const observationRows = await tx
        .select()
        .from(observations)
        .where(inArray(observations.sourceId, sourceRows.map((source) => source.id)));
      const publishedObservations = observationRows.filter((observation) =>
        plan.some((entry) => entry.lab.firstSeenAt.getTime() === observation.fetchedAt.getTime()),
      );
      expect(publishedObservations).toHaveLength(2);
      for (const observation of publishedObservations) {
        const entry = plan.find((item) =>
          sourceRows.some((source) => source.id === observation.sourceId && source.url === item.lab.sourceUrl),
        );
        if (entry === undefined) {
          throw new Error("observation does not match a seed lab");
        }
        expect(observation.rawContent).toBe(entry.rawContent);
        expect(observation.rawContentHash).toBe(sha256(entry.rawContent));
        expect(observation.contentHash).toBe(sha256(JSON.stringify(entry.parsedData)));
        expect(observation.archiveUrl).toBeNull();
        expect(observation.archiveStatus).toBe("pending");
        expect(observation.fetchedAt).toEqual(entry.lab.firstSeenAt);
      }

      const pendingObservations = observationRows.filter(
        (observation) =>
          !plan.some((entry) => entry.lab.firstSeenAt.getTime() === observation.fetchedAt.getTime()),
      );
      expect(pendingObservations).toHaveLength(1);
      const pending = pendingObservations[0];
      expect(pending?.fetchedAt).toEqual(new Date("2026-11-01T00:00:00.000Z"));
      expect(JSON.stringify(pending?.parsedData)).toContain("999");
      expect(pending?.rawContent).toContain("Not a published price.");

      const itemRows = await tx
        .select()
        .from(observationItems)
        .where(inArray(observationItems.observationId, observationRows.map((observation) => observation.id)));
      const confirmedItems = itemRows.filter((item) => item.reviewStatus === "confirmed");
      const flaggedItems = itemRows.filter((item) => item.reviewStatus === "needs_review");
      expect(confirmedItems).toHaveLength(6);
      expect(confirmedItems.every((item) => item.reviewedBy === "seed")).toBe(true);
      expect(
        confirmedItems.every((item) => {
          const offering = offeringRows.find((row) => row.id === item.offeringId);
          const storedModel = modelRows.find((row) => row.id === offering?.modelId);
          return item.reviewedAt?.getTime() === labOf(plan, storedModel?.slug ?? "").firstSeenAt.getTime();
        }),
      ).toBe(true);
      expect(flaggedItems).toHaveLength(1);
      expect(flaggedItems[0]?.reviewedBy).toBeNull();
      expect(flaggedItems[0]?.reviewedAt).toBeNull();
      const mythos = modelRows.find((model) => model.slug === "claude-mythos-5.1");
      const mythosOffering = offeringRows.find((offering) => offering.modelId === mythos?.id);
      expect(flaggedItems[0]?.offeringId).toBe(mythosOffering?.id);
      const fable = modelRows.find((model) => model.slug === "claude-fable-5.1");
      const fableOffering = offeringRows.find((offering) => offering.modelId === fable?.id);
      expect(
        itemRows
          .filter((item) => item.offeringId === fableOffering?.id)
          .every((item) => item.reviewStatus === "confirmed"),
      ).toBe(true);

      const logRows = await tx
        .select()
        .from(fetchLog)
        .where(inArray(fetchLog.sourceId, sourceRows.map((source) => source.id)));
      expect(logRows).toHaveLength(0);

      const versionRows = await tx
        .select()
        .from(priceVersions)
        .where(inArray(priceVersions.offeringId, offeringRows.map((offering) => offering.id)));
      expect(versionRows).toHaveLength(6);
      for (const version of versionRows) {
        expect(version.lastSeenAt).toBeNull();
        expect(version.announcedOn).toBeNull();
        expect(version.retractedAt).toBeNull();
        expect(version.replacesVersionId).toBeNull();
        const offering = offeringRows.find((item) => item.id === version.offeringId);
        const storedModel = modelRows.find((item) => item.id === offering?.modelId);
        const lab = labOf(plan, storedModel?.slug ?? "");
        expect(version.firstSeenAt).toEqual(lab.firstSeenAt);
        expect(pricePrecisionLabel({ firstSeenAt: version.firstSeenAt, announcedOn: version.announcedOn })).toEqual({
          kind: "observed",
          chartStart: lab.slug === "openai" ? "2026-11-05" : "2026-10-18",
          wording: "changed on or before",
        });
        const expected = model(plan, storedModel?.slug ?? "");
        const amounts = await tx
          .select()
          .from(priceComponents)
          .where(eq(priceComponents.priceVersionId, version.id));
        expect(priced(amounts)).toEqual(
          priced(
            expected.components.map((component) => ({
              dimension: component.dimension,
              amount: component.amount,
              condition: component.condition ?? {},
            })),
          ),
        );
      }
    });
  }, 30_000);

  it("throws when the anthropic lab already exists and does not open another price", async () => {
    await withSeed(async (tx) => {
      await runSeed(tx);
      const labRows = await tx.select().from(labs).where(eq(labs.slug, "anthropic"));
      const modelRows = await tx
        .select()
        .from(models)
        .where(inArray(models.labId, labRows.map((lab) => lab.id)));
      const offeringRows = await tx
        .select()
        .from(offerings)
        .where(inArray(offerings.modelId, modelRows.map((model) => model.id)));
      const before = await tx
        .select({ id: priceVersions.id })
        .from(priceVersions)
        .where(inArray(priceVersions.offeringId, offeringRows.map((offering) => offering.id)));

      await expect(runSeed(tx)).rejects.toThrow(/anthropic already exists/);

      const after = await tx
        .select({ id: priceVersions.id })
        .from(priceVersions)
        .where(inArray(priceVersions.offeringId, offeringRows.map((offering) => offering.id)));
      expect(after).toEqual(before);
    });
  }, 30_000);

  it("does not add a second pending snapshot when Mythos is already flagged", async () => {
    await withSeed(async (tx) => {
      await runSeed(tx);
      const before = await tx.select({ id: observations.id }).from(observations);
      const pricesBefore = await tx.select({ id: priceVersions.id }).from(priceVersions);

      await expect(plantSeedPendingExample(tx)).resolves.toBe("already-present");

      const after = await tx.select({ id: observations.id }).from(observations);
      const pricesAfter = await tx.select({ id: priceVersions.id }).from(priceVersions);
      expect(after).toEqual(before);
      expect(pricesAfter).toEqual(pricesBefore);
    });
  }, 30_000);

  it("throws when Claude Mythos 5.1 is not in the database", async () => {
    await withSeed(async (tx) => {
      await expect(plantSeedPendingExample(tx)).rejects.toThrow(
        /claude-mythos-5.1 is not in the database/,
      );
    });
  });

  async function withSeed(run: (tx: Parameters<typeof runSeed>[0]) => Promise<void>): Promise<void> {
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
    super("seed test rolled back");
    this.name = "RolledBack";
  }
}

function rowsFor(labSlug: "anthropic" | "openai") {
  const lab = SEED_LABS.find((item) => item.slug === labSlug);
  if (lab === undefined) {
    throw new Error(`${labSlug} lab missing from the seed list`);
  }
  const rawContent = readFileSync(lab.fixturePath, "utf8");
  const parsed =
    labSlug === "anthropic" ? parseAnthropicPricing(rawContent) : parseOpenAiPricing(rawContent);
  return parsed.rows;
}

function slugs(plan: SeedPlanEntry[]): string[] {
  return plan.flatMap((entry) => entry.models.map((item) => item.slug));
}

function labOf(plan: SeedPlanEntry[], slug: string): SeedPlanEntry["lab"] {
  const entry = plan.find((item) => item.models.some((model) => model.slug === slug));
  if (entry === undefined) {
    throw new Error(`seed plan is missing ${slug}`);
  }
  return entry.lab;
}

function model(plan: SeedPlanEntry[], slug: string) {
  const found = plan.flatMap((entry) => entry.models).find((item) => item.slug === slug);
  if (found === undefined) {
    throw new Error(`seed plan is missing ${slug}`);
  }
  return found;
}

function priced(
  components: { dimension: string; amount: string; condition?: unknown }[],
): { dimension: string; amount: string; condition: unknown }[] {
  return components
    .map((component) => ({
      dimension: component.dimension,
      amount: component.amount,
      condition: component.condition ?? {},
    }))
    .sort((left, right) => {
      const byDimension = left.dimension.localeCompare(right.dimension);
      if (byDimension !== 0) {
        return byDimension;
      }
      return JSON.stringify(left.condition).localeCompare(JSON.stringify(right.condition));
    });
}

function sha256(value: string): string {
  return createHash("sha256").update(value).digest("hex");
}
