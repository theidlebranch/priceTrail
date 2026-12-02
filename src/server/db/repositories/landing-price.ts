import { and, asc, eq, isNull } from "drizzle-orm";
import type { PostgresJsDatabase } from "drizzle-orm/postgres-js";
import * as schema from "@/server/db/schema";
import {
  labs,
  models,
  observationItems,
  observations,
  offerings,
  priceVersionEvidence,
  priceVersions,
  sources,
} from "@/server/db/schema";
import { findModelDetail, type ModelDetailRead } from "@/server/db/repositories/model-detail";

/**
 * Select-only read for the home page spotlight model.
 *
 * Picks one published price to feature, then loads that model through
 * findModelDetail(). This file does not select raw_content, parsed_data,
 * or grounding_result. It does not call publishPriceVersion().
 */

type Schema = typeof schema;
type LandingDb = PostgresJsDatabase<Schema>;

export type LandingSpotlightKind = "change" | "no_change_yet";

export type LandingPriceEvidence = {
  fetchedAt: Date;
  archiveUrl: string | null;
  rawContentHash: string;
};

export type LandingPriceMeta = {
  spotlightKind: LandingSpotlightKind;
  spotlightVersionId: number;
  spotlightFirstSeenAt: Date;
  previousLastSeenAt: Date | null;
  sourceUrl: string;
  lastCheckedAt: Date | null;
  evidence: LandingPriceEvidence | null;
};

export type LandingPriceRead = {
  labSlug: string;
  modelSlug: string;
  detail: ModelDetailRead;
  meta: LandingPriceMeta;
};

type VersionRow = {
  versionId: number;
  offeringId: number;
  firstSeenAt: Date;
  lastSeenAt: Date | null;
  labSlug: string;
  modelSlug: string;
};

export async function findLandingPrice(db: LandingDb): Promise<LandingPriceRead | null> {
  const versionRows = await db
    .select({
      versionId: priceVersions.id,
      offeringId: priceVersions.offeringId,
      firstSeenAt: priceVersions.firstSeenAt,
      lastSeenAt: priceVersions.lastSeenAt,
      labSlug: labs.slug,
      modelSlug: models.slug,
    })
    .from(priceVersions)
    .innerJoin(offerings, eq(priceVersions.offeringId, offerings.id))
    .innerJoin(models, eq(offerings.modelId, models.id))
    .innerJoin(labs, eq(models.labId, labs.id))
    .where(and(eq(offerings.region, "global"), isNull(priceVersions.retractedAt)))
    .orderBy(asc(priceVersions.firstSeenAt), asc(priceVersions.id));

  const picked = pickSpotlight(versionRows);
  if (picked === null) {
    return null;
  }

  const spotlightRow = versionRows.find((row) => row.versionId === picked.versionId);
  if (spotlightRow === undefined) {
    throw new Error("spotlight version row is missing");
  }

  const detail = await findModelDetail(db, picked.labSlug, picked.modelSlug);
  if (detail === null) {
    throw new Error("spotlight model is missing from the catalog");
  }

  if (detail.offerings.length !== 1) {
    throw new Error("spotlight model has more than one global offering");
  }

  const offering = detail.offerings[0]!;
  const officialUrls = offering.officialSourceUrls.filter((url) => url.trim().length > 0);
  if (officialUrls.length === 0) {
    throw new Error("spotlight model has no official source URL");
  }
  if (officialUrls.length > 1) {
    throw new Error("spotlight model has more than one official source URL");
  }
  const sourceUrl = officialUrls[0]!;

  const sourceRows = await db
    .select({ lastCheckedAt: sources.lastCheckedAt })
    .from(sources)
    .where(eq(sources.url, sourceUrl))
    .limit(1);
  const sourceRow = sourceRows[0];
  if (sourceRow === undefined) {
    throw new Error("official source row is missing for the spotlight URL");
  }

  const evidence = await readSpotlightEvidence(db, picked.versionId);

  return {
    labSlug: picked.labSlug,
    modelSlug: picked.modelSlug,
    detail,
    meta: {
      spotlightKind: picked.kind,
      spotlightVersionId: picked.versionId,
      spotlightFirstSeenAt: spotlightRow.firstSeenAt,
      previousLastSeenAt: picked.previousLastSeenAt,
      sourceUrl,
      lastCheckedAt: sourceRow.lastCheckedAt,
      evidence,
    },
  };
}

export function pickSpotlight(rows: VersionRow[]): {
  labSlug: string;
  modelSlug: string;
  versionId: number;
  kind: LandingSpotlightKind;
  previousLastSeenAt: Date | null;
} | null {
  if (rows.length === 0) {
    return null;
  }

  const byOffering = new Map<number, VersionRow[]>();
  for (const row of rows) {
    const list = byOffering.get(row.offeringId) ?? [];
    list.push(row);
    byOffering.set(row.offeringId, list);
  }

  const changeCandidates: (VersionRow & { previousLastSeenAt: Date | null })[] = [];
  for (const versions of byOffering.values()) {
    versions.sort(
      (left, right) =>
        left.firstSeenAt.getTime() - right.firstSeenAt.getTime() || left.versionId - right.versionId,
    );
    if (versions.length < 2) {
      continue;
    }
    for (let index = 1; index < versions.length; index += 1) {
      const current = versions[index]!;
      const previous = versions[index - 1]!;
      changeCandidates.push({
        ...current,
        previousLastSeenAt: previous.lastSeenAt,
      });
    }
  }

  if (changeCandidates.length > 0) {
    const picked = changeCandidates.reduce((best, current) =>
      isLaterVersion(current, best) ? current : best,
    );
    return {
      labSlug: picked.labSlug,
      modelSlug: picked.modelSlug,
      versionId: picked.versionId,
      kind: "change",
      previousLastSeenAt: picked.previousLastSeenAt,
    };
  }

  const openVersions = rows.filter((row) => row.lastSeenAt === null);
  if (openVersions.length === 0) {
    return null;
  }

  const picked = openVersions.reduce((best, current) =>
    isLaterVersion(current, best) ? current : best,
  );
  return {
    labSlug: picked.labSlug,
    modelSlug: picked.modelSlug,
    versionId: picked.versionId,
    kind: "no_change_yet",
    previousLastSeenAt: null,
  };
}

function isLaterVersion(
  left: { firstSeenAt: Date; versionId: number },
  right: { firstSeenAt: Date; versionId: number },
): boolean {
  const leftTime = left.firstSeenAt.getTime();
  const rightTime = right.firstSeenAt.getTime();
  if (leftTime !== rightTime) {
    return leftTime > rightTime;
  }
  return left.versionId > right.versionId;
}

async function readSpotlightEvidence(
  db: LandingDb,
  priceVersionId: number,
): Promise<LandingPriceEvidence | null> {
  const rows = await db
    .select({
      fetchedAt: observations.fetchedAt,
      archiveUrl: observations.archiveUrl,
      rawContentHash: observations.rawContentHash,
    })
    .from(priceVersionEvidence)
    .innerJoin(
      observationItems,
      eq(priceVersionEvidence.observationItemId, observationItems.id),
    )
    .innerJoin(observations, eq(observationItems.observationId, observations.id))
    .where(eq(priceVersionEvidence.priceVersionId, priceVersionId));

  if (rows.length > 1) {
    throw new Error(`price version ${priceVersionId} has more than one evidence row`);
  }
  const row = rows[0];
  if (row === undefined) {
    return null;
  }
  if (row.rawContentHash.length === 0) {
    throw new Error("raw content hash is blank");
  }
  return {
    fetchedAt: row.fetchedAt,
    archiveUrl: row.archiveUrl,
    rawContentHash: row.rawContentHash,
  };
}
