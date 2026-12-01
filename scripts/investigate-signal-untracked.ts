import { createDb } from "@/server/db/client";
import { parseDatabaseEnv } from "@/server/env";
import {
  labs,
  modelAliases,
  models,
  offerings,
  priceVersions,
  reviewItems,
  sources,
} from "@/server/db/schema";
import { and, asc, eq, sql } from "drizzle-orm";

const sourceId = Number(process.argv[2] ?? "1228");

async function main() {
  const { databaseUrl } = parseDatabaseEnv(process.env);
  const { db, close } = createDb(databaseUrl);

  const src = (
    await db
      .select({ id: sources.id, url: sources.url, type: sources.type })
      .from(sources)
      .where(eq(sources.id, sourceId))
      .limit(1)
  )[0];

  if (src === undefined) {
    console.log(JSON.stringify({ error: "no source", sourceId }, null, 2));
    await close();
    return;
  }

  const pending = await db
    .select({
      id: reviewItems.id,
      rawSlug: reviewItems.rawSlug,
      rawName: reviewItems.rawName,
      lab: labs.slug,
    })
    .from(reviewItems)
    .innerJoin(labs, eq(reviewItems.labId, labs.id))
    .where(
      and(
        eq(reviewItems.sourceId, sourceId),
        eq(reviewItems.status, "pending_review"),
        eq(reviewItems.kind, "untracked_model"),
      ),
    )
    .orderBy(asc(reviewItems.rawSlug));

  const buckets = {
    stalePublished: 0,
    trackedNoPrice: 0,
    aliasAlreadyLinks: 0,
    trulyNew: 0,
  };

  const sample: {
    reviewId: number;
    lab: string;
    witnessSlug: string;
    bucket: string;
    catalogSlug: string | null;
    publishedPrices: number;
  }[] = [];

  for (const row of pending) {
    const exact = await db
      .select({ id: models.id, slug: models.slug })
      .from(models)
      .innerJoin(labs, eq(models.labId, labs.id))
      .where(and(eq(labs.slug, row.lab), eq(models.slug, row.rawSlug)))
      .limit(1);

    let pubCount = 0;
    if (exact[0] !== undefined) {
      const pub = await db
        .select({ count: sql<number>`count(*)::int` })
        .from(priceVersions)
        .innerJoin(offerings, eq(priceVersions.offeringId, offerings.id))
        .where(eq(offerings.modelId, exact[0].id));
      pubCount = pub[0]?.count ?? 0;
    }

    const alias = await db
      .select({ modelSlug: models.slug })
      .from(modelAliases)
      .innerJoin(models, eq(modelAliases.modelId, models.id))
      .innerJoin(labs, eq(models.labId, labs.id))
      .where(
        and(
          eq(modelAliases.alias, row.rawSlug),
          eq(modelAliases.kind, "witness_slug"),
          eq(labs.slug, row.lab),
        ),
      )
      .limit(1);

    let bucket: string;
    if (exact[0] !== undefined && pubCount > 0) {
      bucket = "stalePublished";
      buckets.stalePublished += 1;
    } else if (exact[0] !== undefined) {
      bucket = "trackedNoPrice";
      buckets.trackedNoPrice += 1;
    } else if (alias[0] !== undefined) {
      bucket = "aliasAlreadyLinks";
      buckets.aliasAlreadyLinks += 1;
    } else {
      bucket = "trulyNew";
      buckets.trulyNew += 1;
    }

    if (sample.length < 15) {
      sample.push({
        reviewId: row.id,
        lab: row.lab,
        witnessSlug: row.rawSlug,
        bucket,
        catalogSlug: exact[0]?.slug ?? alias[0]?.modelSlug ?? null,
        publishedPrices: pubCount,
      });
    }
  }

  console.log(
    JSON.stringify(
      {
        source: src,
        pendingUntracked: pending.length,
        buckets,
        sample,
      },
      null,
      2,
    ),
  );

  await close();
}

main().catch((error: unknown) => {
  if (error instanceof Error) {
    console.error(error.message);
    console.error(error.stack);
  } else {
    console.error("investigate failed");
  }
  process.exit(1);
});