import { and, asc, desc, eq, inArray, or } from "drizzle-orm";
import type { ReviewQueueDb } from "@/server/db/repositories/review-queue";
import { reviewItems, labs, observations, sources } from "@/server/db/schema";
import { OFFICIAL_MODEL_LIST_URLS } from "@/server/sources/official-model-list";
import {
  filterWitnessUntrackedForInbox,
  witnessUntrackedRowVisible,
} from "@/server/witness/witness-untracked-inbox";
import { loadOfficialChatSlugsByLab } from "@/server/witness/official-chat-slugs";
import { loadTrackedWitnessModelsForEligibility } from "@/server/witness/tracked-for-eligibility";

/**
 * Read door for Review items on review_items.
 *
 * This file only runs SELECT. Add and publish lives in
 * publishNewOfficialModel(). Approve lives in approveNewName().
 * Reject lives in rejectCandidateModel().
 * The list is pending cards from an official page, a model list, or a
 * Witness.
 */

export type ReviewItemSourceType = "official" | "platform_api" | "witness";

export type OfficialCandidateListRead = {
  id: number;
  status: string;
  kind: string;
  hint: string | null;
  labName: string;
  modelName: string;
  sourceUrl: string;
  sourceType: ReviewItemSourceType;
  firstSeenAt: Date;
};

export type OfficialCandidateDetailRead = {
  id: number;
  status: string;
  kind: string;
  hint: string | null;
  labName: string;
  modelName: string;
  modelSlug: string;
  sourceUrl: string;
  sourceType: ReviewItemSourceType;
  firstSeenAt: Date;
  fetchedAt: Date | null;
  parsedData: unknown;
};

const REVIEW_ITEM_SOURCE = or(
  eq(sources.type, "official"),
  eq(sources.type, "witness"),
  and(eq(sources.type, "platform_api"), inArray(sources.url, [...OFFICIAL_MODEL_LIST_URLS])),
);

/**
 * True when this id is a pending Review item the inbox can open.
 *
 * The request proxy calls this before the page shell starts.
 */
export async function hasOfficialCandidate(db: ReviewQueueDb, id: number): Promise<boolean> {
  const rows = await db
    .select({
      id: reviewItems.id,
      status: reviewItems.status,
      kind: reviewItems.kind,
      rawSlug: reviewItems.rawSlug,
      labSlug: labs.slug,
      sourceType: sources.type,
    })
    .from(reviewItems)
    .innerJoin(sources, eq(sources.id, reviewItems.sourceId))
    .innerJoin(labs, eq(reviewItems.labId, labs.id))
    .where(and(eq(reviewItems.id, id), REVIEW_ITEM_SOURCE))
    .limit(1);
  const row = rows[0];
  if (row === undefined) {
    return false;
  }
  if (
    row.sourceType !== "witness" ||
    row.kind !== "untracked_model" ||
    row.status !== "pending_review"
  ) {
    return true;
  }
  const officialChatSlugs = await loadOfficialChatSlugsByLab(db);
  const tracked = await loadTrackedWitnessModelsForEligibility(db);
  return witnessUntrackedRowVisible(
    {
      sourceType: "witness",
      kind: row.kind,
      status: row.status,
      labSlug: row.labSlug,
      rawSlug: row.rawSlug,
    },
    tracked,
    officialChatSlugs,
  );
}

export async function listPendingOfficialCandidates(
  db: ReviewQueueDb,
): Promise<OfficialCandidateListRead[]> {
  const rows = await db
    .select({
      id: reviewItems.id,
      status: reviewItems.status,
      kind: reviewItems.kind,
      hint: reviewItems.hint,
      labName: labs.name,
      labSlug: labs.slug,
      modelName: reviewItems.rawName,
      rawSlug: reviewItems.rawSlug,
      sourceUrl: sources.url,
      sourceType: sources.type,
      firstSeenAt: reviewItems.firstSeenAt,
    })
    .from(reviewItems)
    .innerJoin(labs, eq(labs.id, reviewItems.labId))
    .innerJoin(sources, eq(sources.id, reviewItems.sourceId))
    .where(and(eq(reviewItems.status, "pending_review"), REVIEW_ITEM_SOURCE))
    .orderBy(asc(labs.name), asc(reviewItems.rawSlug));
  const visible = await filterWitnessUntrackedForInbox(
    db,
    rows.map((row) => ({
      ...row,
      sourceType: readReviewItemSourceType(row.sourceType),
    })),
  );
  const visibleIds = new Set(visible.map((row) => row.id));
  return rows.filter((row) => visibleIds.has(row.id)).map((row) => ({
    id: row.id,
    status: row.status,
    kind: row.kind,
    hint: row.hint,
    labName: row.labName,
    modelName: row.modelName,
    sourceUrl: row.sourceUrl,
    sourceType: readReviewItemSourceType(row.sourceType),
    firstSeenAt: row.firstSeenAt,
  }));
}

export async function findOfficialCandidate(
  db: ReviewQueueDb,
  id: number,
): Promise<OfficialCandidateDetailRead | null> {
  const rows = await db
    .select({
      id: reviewItems.id,
      status: reviewItems.status,
      kind: reviewItems.kind,
      hint: reviewItems.hint,
      labName: labs.name,
      modelName: reviewItems.rawName,
      modelSlug: reviewItems.rawSlug,
      sourceUrl: sources.url,
      sourceType: sources.type,
      sourceId: reviewItems.sourceId,
      firstSeenAt: reviewItems.firstSeenAt,
    })
    .from(reviewItems)
    .innerJoin(labs, eq(labs.id, reviewItems.labId))
    .innerJoin(sources, eq(sources.id, reviewItems.sourceId))
    .where(and(eq(reviewItems.id, id), REVIEW_ITEM_SOURCE))
    .limit(1);
  const card = rows[0];
  if (card === undefined) {
    return null;
  }
  const sourceType = readReviewItemSourceType(card.sourceType);

  const snapshots =
    sourceType === "official"
      ? await db
          .select({
            fetchedAt: observations.fetchedAt,
            parsedData: observations.parsedData,
          })
          .from(observations)
          .where(eq(observations.sourceId, card.sourceId))
          .orderBy(desc(observations.fetchedAt), desc(observations.id))
          .limit(1)
      : [];
  const snapshot = snapshots[0];
  return {
    id: card.id,
    status: card.status,
    kind: card.kind,
    hint: card.hint,
    labName: card.labName,
    modelName: card.modelName,
    modelSlug: card.modelSlug,
    sourceUrl: card.sourceUrl,
    sourceType,
    firstSeenAt: card.firstSeenAt,
    fetchedAt: snapshot?.fetchedAt ?? null,
    parsedData: snapshot?.parsedData ?? null,
  };
}

function readReviewItemSourceType(value: string): ReviewItemSourceType {
  if (value !== "official" && value !== "platform_api" && value !== "witness") {
    throw new Error(`review item source type ${value} is not known`);
  }
  return value;
}
