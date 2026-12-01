import type { LabSlug, TrackedWitnessModel } from "@/core/witness/compare-litellm";

/**
 * Whether a Witness new-name row can stay in Review.
 *
 * The official model list comes from the latest successful list read.
 * A missing list for one lab waits, so a missing API key does not hide
 * every name. This file does not open a database.
 */

export type OfficialChatSlugsByLab = Partial<Record<LabSlug, ReadonlySet<string>>>;

export type PendingWitnessUntracked = {
  id: number;
  labSlug: LabSlug;
  rawSlug: string;
};

export type WitnessUntrackedSettlement = {
  alreadyTracked: { reviewItemId: number; modelId: number }[];
  notOnModelList: number[];
};

const ALREADY_TRACKED_NOTE =
  "Catalog already tracks this slug. Settled automatically on a witness read.";
const NOT_ON_MODEL_LIST_NOTE =
  "Slug is not on this lab's official model list. Settled automatically on a witness read.";

export { ALREADY_TRACKED_NOTE, NOT_ON_MODEL_LIST_NOTE };

export function witnessSlugTrackedInCatalog(
  labSlug: LabSlug,
  slug: string,
  tracked: readonly TrackedWitnessModel[],
): { tracked: true; modelId: number } | { tracked: false } {
  for (const model of tracked) {
    if (model.labSlug !== labSlug) {
      continue;
    }
    if (model.modelSlug === slug || model.aliases.includes(slug)) {
      return { tracked: true, modelId: model.modelId };
    }
  }
  return { tracked: false };
}

/**
 * false means the lab has a list and this slug is not on it.
 * true means on the list. defer means no list yet.
 */
export function officialModelListVerdict(
  labSlug: LabSlug,
  slug: string,
  officialChatSlugs: OfficialChatSlugsByLab,
): true | false | "defer" {
  const list = officialChatSlugs[labSlug];
  if (list === undefined) {
    return "defer";
  }
  return list.has(slug);
}

export function witnessUntrackedBelongsInInbox(
  labSlug: LabSlug,
  slug: string,
  tracked: readonly TrackedWitnessModel[],
  officialChatSlugs: OfficialChatSlugsByLab,
): boolean {
  if (witnessSlugTrackedInCatalog(labSlug, slug, tracked).tracked) {
    return false;
  }
  const verdict = officialModelListVerdict(labSlug, slug, officialChatSlugs);
  return verdict !== false;
}

export function planWitnessUntrackedSettlements(
  pending: readonly PendingWitnessUntracked[],
  tracked: readonly TrackedWitnessModel[],
  officialChatSlugs: OfficialChatSlugsByLab,
): WitnessUntrackedSettlement {
  const alreadyTracked: WitnessUntrackedSettlement["alreadyTracked"] = [];
  const notOnModelList: number[] = [];

  for (const card of pending) {
    const catalog = witnessSlugTrackedInCatalog(card.labSlug, card.rawSlug, tracked);
    if (catalog.tracked) {
      alreadyTracked.push({ reviewItemId: card.id, modelId: catalog.modelId });
      continue;
    }
    if (officialModelListVerdict(card.labSlug, card.rawSlug, officialChatSlugs) === false) {
      notOnModelList.push(card.id);
    }
  }

  alreadyTracked.sort((left, right) => left.reviewItemId - right.reviewItemId);
  notOnModelList.sort((left, right) => left - right);
  return { alreadyTracked, notOnModelList };
}