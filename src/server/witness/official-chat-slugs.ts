import { and, desc, eq } from "drizzle-orm";
import type { LabSlug } from "@/core/witness/compare-litellm";
import type { OfficialChatSlugsByLab } from "@/core/witness/witness-untracked-eligibility";
import { sources, witnessReads } from "@/server/db/schema";
import type { ReviewQueueDb } from "@/server/db/repositories/review-queue";
import {
  ANTHROPIC_MODELS_URL,
  GOOGLE_MODELS_URL,
  OPENAI_MODELS_URL,
} from "@/server/sources/official-model-list";

/**
 * Latest successful official model list ids per lab.
 *
 * A lab with no stored list is left out so witness rules wait for that
 * read. This file only runs SELECT.
 */

const LIST_URL_BY_LAB: Record<LabSlug, string> = {
  openai: OPENAI_MODELS_URL,
  anthropic: ANTHROPIC_MODELS_URL,
  google: GOOGLE_MODELS_URL,
};

export async function loadOfficialChatSlugsByLab(db: ReviewQueueDb): Promise<OfficialChatSlugsByLab> {
  const byLab: OfficialChatSlugsByLab = {};
  for (const lab of ["anthropic", "openai", "google"] as const) {
    const url = LIST_URL_BY_LAB[lab];
    const sourceRows = await db
      .select({ id: sources.id })
      .from(sources)
      .where(eq(sources.url, url))
      .limit(1);
    const sourceId = sourceRows[0]?.id;
    if (sourceId === undefined) {
      continue;
    }
    const readRows = await db
      .select({ seenSlugs: witnessReads.seenSlugs })
      .from(witnessReads)
      .where(and(eq(witnessReads.sourceId, sourceId), eq(witnessReads.outcome, "ok")))
      .orderBy(desc(witnessReads.fetchedAt), desc(witnessReads.id))
      .limit(1);
    const seen = readRows[0]?.seenSlugs;
    if (seen === undefined || !Array.isArray(seen) || seen.some((slug) => typeof slug !== "string")) {
      continue;
    }
    byLab[lab] = new Set(seen);
  }
  return byLab;
}