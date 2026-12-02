import { and, eq } from "drizzle-orm";
import { PRICING_PAGE_MISS_HINT } from "@/core/pricing/official-candidates";
import { reviewerId } from "@/core/auth/review-access";
import { ReviewRefusal } from "@/core/review/confirm-price";
import { createCatalogRepository } from "@/server/db/repositories/catalog";
import { reviewItems, labs, models, sources } from "@/server/db/schema";
import type { SignalDb } from "@/server/pipeline/read-litellm-signal";
import { isOfficialModelListUrl } from "@/server/sources/official-model-list";

/**
 * Accept a retirement review item.
 *
 * The card, and the model when a retirement is not tracked yet, share
 * one transaction. Accept sets retired_at to the review time passed
 * in. A retirement from a model list or a pricing page creates one
 * global official-api offering when the model is new. A pricing-page
 * miss hint only stamps a model we already track. Reject is a separate
 * function and leaves the model as it is. A blank note writes nothing.
 * A second decision throws. This file does not call publishPriceVersion()
 * and does not call new Date().
 */

const LABS = new Set(["anthropic", "openai", "google"]);

export type AcceptModelRetirementInput = {
  candidateId: number;
  note: string;
  reviewedBy: string;
  reviewedAt: Date;
};

export async function acceptModelRetirement(
  db: SignalDb,
  input: AcceptModelRetirementInput,
): Promise<{ modelId: number }> {
  const candidateId = readCandidateId(input.candidateId);
  const note = readNote(input.note);
  const reviewedBy = readReviewer(input.reviewedBy);
  const reviewedAt = readReviewedAt(input.reviewedAt);

  return db.transaction(async (tx) => {
    const locked = await tx
      .select({ id: reviewItems.id })
      .from(reviewItems)
      .where(eq(reviewItems.id, candidateId))
      .limit(1)
      .for("update");
    if (locked.length === 0) {
      throw new ReviewRefusal("review item was not found");
    }

    const card = await loadCard(tx, candidateId);
    if (card.status !== "pending_review") {
      throw new ReviewRefusal(`review item ${card.id} is not pending`);
    }
    if (card.kind !== "retirement") {
      throw new ReviewRefusal("Untracked model rows are not accepted here");
    }
    const pricingPageMiss = card.hint === PRICING_PAGE_MISS_HINT;
    const pricingPage = card.sourceType === "official";
    const modelList = card.sourceType === "platform_api" && isOfficialModelListUrl(card.sourceUrl);
    if (pricingPageMiss && !pricingPage) {
      throw new ReviewRefusal("A pricing-page miss retirement must come from an official pricing page");
    }
    if (!pricingPageMiss && !pricingPage && !modelList) {
      throw new ReviewRefusal("source url is not an official model list or pricing page");
    }
    if (!LABS.has(card.labSlug)) {
      throw new ReviewRefusal(`lab ${card.labSlug} is not a tracked lab`);
    }
    assertPublicModelSlug(card.rawSlug);

    const catalog = createCatalogRepository(tx);
    const existing = await catalog.findModelByLabAndSlug(card.labId, card.rawSlug);
    if (pricingPageMiss && existing === null) {
      throw new ReviewRefusal("This retirement needs a model we already track");
    }
    const modelId = existing?.id ?? (await createRetiredModel(tx, card, reviewedAt)).id;
    if (existing !== null) {
      await tx.update(models).set({ retiredAt: reviewedAt }).where(eq(models.id, existing.id));
    }

    const updated = await tx
      .update(reviewItems)
      .set({
        status: "approved",
        resolvedModelId: modelId,
        reviewedBy,
        reviewedAt,
        reviewNote: note,
      })
      .where(and(eq(reviewItems.id, card.id), eq(reviewItems.status, "pending_review")))
      .returning({ id: reviewItems.id });
    if (updated.length !== 1) {
      throw new ReviewRefusal(`review item ${card.id} is not pending`);
    }
    return { modelId };
  });
}

async function createRetiredModel(
  tx: SignalDb,
  card: { labId: number; rawName: string; rawSlug: string },
  reviewedAt: Date,
): Promise<{ id: number }> {
  const catalog = createCatalogRepository(tx);
  const takenAlias = await catalog.findModelAlias(card.rawSlug);
  if (takenAlias !== null) {
    throw new ReviewRefusal(`model name ${card.rawSlug} is already an alias`);
  }
  const model = await catalog.insertModel({
    labId: card.labId,
    name: card.rawName,
    slug: card.rawSlug,
  });
  await catalog.insertOffering({
    modelId: model.id,
    platform: "official-api",
  });
  await tx.update(models).set({ retiredAt: reviewedAt }).where(eq(models.id, model.id));
  return model;
}

async function loadCard(db: SignalDb, candidateId: number) {
  const rows = await db
    .select({
      id: reviewItems.id,
      status: reviewItems.status,
      kind: reviewItems.kind,
      hint: reviewItems.hint,
      labId: reviewItems.labId,
      labSlug: labs.slug,
      rawName: reviewItems.rawName,
      rawSlug: reviewItems.rawSlug,
      sourceType: sources.type,
      sourceUrl: sources.url,
    })
    .from(reviewItems)
    .innerJoin(sources, eq(sources.id, reviewItems.sourceId))
    .innerJoin(labs, eq(labs.id, reviewItems.labId))
    .where(eq(reviewItems.id, candidateId))
    .limit(1);
  const card = rows[0];
  if (card === undefined) {
    throw new ReviewRefusal("review item was not found");
  }
  return card;
}

function assertPublicModelSlug(slug: string): void {
  if (slug.length === 0 || slug.includes("/") || slug === "." || slug === "..") {
    throw new ReviewRefusal(`model slug is empty, contains a slash, or is "." or ".."`);
  }
}

function readCandidateId(value: number): number {
  if (!Number.isInteger(value) || value <= 0) {
    throw new ReviewRefusal("Review item id must be a whole number");
  }
  return value;
}

function readNote(value: string): string {
  if (typeof value !== "string" || value.trim().length === 0) {
    throw new ReviewRefusal("review note is empty");
  }
  return value.trim();
}

function readReviewer(value: string): string {
  if (typeof value !== "string") {
    throw new ReviewRefusal("reviewed_by is not a reviewer id");
  }
  const separator = value.indexOf(":");
  if (separator <= 0) {
    throw new ReviewRefusal("reviewed_by is not a reviewer id");
  }
  try {
    return reviewerId(value.slice(0, separator), value.slice(separator + 1));
  } catch (error) {
    if (error instanceof Error) {
      throw new ReviewRefusal(`reviewed_by is not a reviewer id. ${error.message}`);
    }
    throw new ReviewRefusal("reviewed_by is not a reviewer id");
  }
}

function readReviewedAt(value: Date): Date {
  if (!(value instanceof Date) || Number.isNaN(value.getTime())) {
    throw new ReviewRefusal("reviewedAt must be a valid date");
  }
  return value;
}