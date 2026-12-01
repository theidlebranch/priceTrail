import type { LabSlug } from "@/core/witness/compare-litellm";
import { witnessUntrackedBelongsInInbox } from "@/core/witness/witness-untracked-eligibility";
import type { ReviewItemSourceType } from "@/server/db/repositories/official-candidates";
import type { ReviewQueueDb } from "@/server/db/repositories/review-queue";
import { loadOfficialChatSlugsByLab } from "@/server/witness/official-chat-slugs";
import { loadTrackedWitnessModelsForEligibility } from "@/server/witness/tracked-for-eligibility";

/**
 * The same witness untracked rules the inbox and signal counts use.
 */

export type WitnessUntrackedInboxRow = {
  id?: number;
  sourceType: ReviewItemSourceType;
  kind: string;
  status: string;
  labSlug: string;
  rawSlug: string;
};

export async function countEligiblePendingWitnessUntracked(
  db: ReviewQueueDb,
  rows: readonly WitnessUntrackedInboxRow[],
): Promise<number> {
  return (await filterWitnessUntrackedForInbox(db, rows)).length;
}

export async function filterWitnessUntrackedForInbox<T extends WitnessUntrackedInboxRow>(
  db: ReviewQueueDb,
  rows: readonly T[],
): Promise<T[]> {
  const needsFilter = rows.some(
    (row) =>
      row.sourceType === "witness" &&
      row.kind === "untracked_model" &&
      row.status === "pending_review",
  );
  if (!needsFilter) {
    return [...rows];
  }
  const officialChatSlugs = await loadOfficialChatSlugsByLab(db);
  const tracked = await loadTrackedWitnessModelsForEligibility(db);
  return rows.filter((row) => witnessUntrackedRowVisible(row, tracked, officialChatSlugs));
}

export function witnessUntrackedRowVisible(
  row: WitnessUntrackedInboxRow,
  tracked: Awaited<ReturnType<typeof loadTrackedWitnessModelsForEligibility>>,
  officialChatSlugs: Awaited<ReturnType<typeof loadOfficialChatSlugsByLab>>,
): boolean {
  if (
    row.sourceType !== "witness" ||
    row.kind !== "untracked_model" ||
    row.status !== "pending_review"
  ) {
    return true;
  }
  const labSlug = readLabSlug(row.labSlug);
  return witnessUntrackedBelongsInInbox(labSlug, row.rawSlug, tracked, officialChatSlugs);
}

function readLabSlug(value: string): LabSlug {
  if (value !== "anthropic" && value !== "openai" && value !== "google") {
    throw new Error(`lab ${value} is not a witness lab`);
  }
  return value;
}