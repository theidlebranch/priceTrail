import { and, asc, eq, inArray } from "drizzle-orm";
import type { LabSlug, TrackedWitnessModel } from "@/core/witness/compare-litellm";
import { labs, modelAliases, models } from "@/server/db/schema";
import type { ReviewQueueDb } from "@/server/db/repositories/review-queue";

/**
 * Tracked models and witness aliases for inbox filtering.
 *
 * Offerings and prices are not loaded. This file only runs SELECT.
 */

const WITNESS_LABS = ["anthropic", "openai", "google"] as const;

export async function loadTrackedWitnessModelsForEligibility(
  db: ReviewQueueDb,
): Promise<TrackedWitnessModel[]> {
  const modelRows = await db
    .select({
      modelId: models.id,
      modelSlug: models.slug,
      labSlug: labs.slug,
    })
    .from(models)
    .innerJoin(labs, eq(models.labId, labs.id))
    .where(inArray(labs.slug, [...WITNESS_LABS]))
    .orderBy(asc(models.id));

  if (modelRows.length === 0) {
    return [];
  }

  const modelIds = modelRows.map((row) => row.modelId);
  const aliasRows = await db
    .select({ modelId: modelAliases.modelId, alias: modelAliases.alias })
    .from(modelAliases)
    .where(and(inArray(modelAliases.modelId, modelIds), eq(modelAliases.kind, "witness_slug")));

  return modelRows.map((row) => {
    if (!isLabSlug(row.labSlug)) {
      throw new Error(`lab ${row.labSlug} is not a witness lab`);
    }
    return {
      modelId: row.modelId,
      labSlug: row.labSlug,
      modelSlug: row.modelSlug,
      aliases: aliasRows.filter((alias) => alias.modelId === row.modelId).map((alias) => alias.alias),
      offeringId: null,
      openComponents: [],
    };
  });
}

function isLabSlug(value: string): value is LabSlug {
  return value === "anthropic" || value === "openai" || value === "google";
}