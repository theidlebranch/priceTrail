import { and, asc, desc, eq, inArray, isNull, sql } from "drizzle-orm";
import type { ExtractTablesWithRelations } from "drizzle-orm";
import type { PgTransaction } from "drizzle-orm/pg-core";
import type { PostgresJsDatabase, PostgresJsQueryResultHKT } from "drizzle-orm/postgres-js";
import type { Condition, NormalizedPrice } from "@/core/pricing/shape";
import {
  compareLiteLLMWitness,
  type LabSlug,
  type OpenComponent,
  type TrackedWitnessModel,
  type WitnessDisagreement,
} from "@/core/witness/compare-litellm";
import {
  ALREADY_TRACKED_NOTE,
  NOT_ON_MODEL_LIST_NOTE,
  type PendingWitnessUntracked,
  type WitnessUntrackedSettlement,
} from "@/core/witness/witness-untracked-eligibility";
import { loadOfficialChatSlugsByLab } from "@/server/witness/official-chat-slugs";
import * as schema from "@/server/db/schema";
import {
  reviewItems,
  fetchTriggers,
  labs,
  modelAliases,
  modelSignals,
  models,
  offerings,
  priceComponents,
  priceVersions,
  sources,
  witnessDisagreements,
  witnessReads,
} from "@/server/db/schema";
import { officialSourceForLab } from "@/server/pipeline/scheduled-visit";
import { fetchOfficialPage, type FetchLike } from "@/server/sources/provider-source";

/**
 * Download one witness list and store what it means for tracked models.
 *
 * LiteLLM and OpenRouter both call this. A failed download or a bad parse
 * stores only the attempt for that source. The previous disagreements,
 * new names, and missing models stay. Two open prices throw and store
 * nothing. A disagreement enqueues one pending fetch_triggers row for that
 * lab's official page. This file does not download that page, and it does
 * not call publishPriceVersion().
 */

type Schema = typeof schema;

export type SignalDb =
  | PostgresJsDatabase<Schema>
  | PgTransaction<PostgresJsQueryResultHKT, Schema, ExtractTablesWithRelations<Schema>>;

export type WitnessSignalResult =
  | {
      kind: "ok";
      isBaseline: boolean;
      agreedCount: number;
      notComparedCount: number;
      disagreementCount: number;
      newModelCount: number;
    }
  | { kind: "fetch_error" | "parse_error"; note: string };

const WITNESS_LABS = ["anthropic", "openai", "google"] as const;

export async function readWitnessList(
  db: SignalDb,
  input: {
    fetchedAt: Date;
    fetchImpl: FetchLike;
    sourceUrl: string;
    label: string;
    witnessSource: "litellm" | "openrouter";
    parse: (payload: unknown) => NormalizedPrice[];
  },
): Promise<WitnessSignalResult> {
  if (!(input.fetchedAt instanceof Date) || Number.isNaN(input.fetchedAt.getTime())) {
    throw new Error("fetchedAt is not a real date");
  }

  let rawContent: string;
  try {
    const page = await fetchOfficialPage(input.sourceUrl, input.label, input.fetchImpl);
    rawContent = page.rawContent;
  } catch (error) {
    const note = error instanceof Error ? error.message : `${input.label} fetch failed`;
    return recordFailure(db, input, "fetch_error", note);
  }

  let rows: NormalizedPrice[];
  try {
    rows = input.parse(JSON.parse(rawContent));
  } catch (error) {
    const note = error instanceof Error ? error.message : `${input.label} parse failed`;
    return recordFailure(db, input, "parse_error", note);
  }

  return db.transaction(async (tx) => {
    const source = await lockWitnessSource(tx, input.sourceUrl, input.label);
    await assertReadOrder(tx, source.id, input.fetchedAt);
    const tracked = await loadTrackedModels(tx);
    const previous = await latestSuccessfulRead(tx, source.id);
    const existing = await loadCandidateSlugs(tx, source.id);
    const officialChatSlugs = await loadOfficialChatSlugsByLab(tx);
    const pendingWitnessUntracked = await loadPendingWitnessUntracked(tx, source.id);
    const compared = compareLiteLLMWitness({
      rows,
      tracked,
      previousSlugs: previous?.seenSlugs ?? null,
      existingCandidateSlugs: existing,
      source: input.witnessSource,
      officialChatSlugs,
      pendingWitnessUntracked,
    });
    await applyWitnessUntrackedSettlements(tx, compared.witnessUntrackedSettlement, input.fetchedAt);
    const labIds = await loadLabIds(tx);

    await tx.insert(witnessReads).values({
      sourceId: source.id,
      fetchedAt: input.fetchedAt,
      outcome: "ok",
      note: "",
      seenSlugs: compared.seenSlugs,
      isBaseline: compared.isBaseline,
      agreedCount: compared.agreedCount,
      notComparedCount: compared.notComparedCount,
    });

    await tx
      .delete(witnessDisagreements)
      .where(and(eq(witnessDisagreements.sourceId, source.id), isNull(witnessDisagreements.resolvedAt)));
    if (compared.disagreements.length > 0) {
      await tx.insert(witnessDisagreements).values(
        compared.disagreements.map((row) => ({
          offeringId: row.offeringId,
          sourceId: source.id,
          dimension: row.dimension,
          detectedAt: input.fetchedAt,
          witnessValue: row.witnessValue,
          ourValue: row.ourValue,
        })),
      );
    }

    await enqueueDisagreementTriggers(tx, {
      tracked,
      disagreements: compared.disagreements,
      createdAt: input.fetchedAt,
    });

    await tx.delete(modelSignals).where(eq(modelSignals.sourceId, source.id));
    if (compared.signals.length > 0) {
      await tx.insert(modelSignals).values(
        compared.signals.map((row) => ({
          modelId: row.modelId,
          sourceId: source.id,
          kind: row.kind,
          detectedAt: input.fetchedAt,
        })),
      );
    }

    if (compared.newModels.length > 0) {
      await tx.insert(reviewItems).values(
        compared.newModels.map((row) => {
          const labId = labIds.get(row.labSlug);
          if (labId === undefined) {
            throw new Error(`lab ${row.labSlug} is not in the catalog`);
          }
          return {
            labId,
            rawName: row.rawName,
            rawSlug: row.rawSlug,
            sourceId: source.id,
            firstSeenAt: input.fetchedAt,
          };
        }),
      );
    }

    return {
      kind: "ok" as const,
      isBaseline: compared.isBaseline,
      agreedCount: compared.agreedCount,
      notComparedCount: compared.notComparedCount,
      disagreementCount: compared.disagreements.length,
      newModelCount: compared.newModels.length,
    };
  });
}

/**
 * One pending visit per lab that disagreed. The official page row has to
 * exist and be active. Zero rows, two rows, or an inactive row throws,
 * and this transaction stores nothing. A pending row for that page is
 * left as it is.
 */
async function enqueueDisagreementTriggers(
  tx: SignalDb,
  input: {
    tracked: readonly TrackedWitnessModel[];
    disagreements: readonly WitnessDisagreement[];
    createdAt: Date;
  },
): Promise<void> {
  if (input.disagreements.length === 0) {
    return;
  }

  const labByOffering = new Map<number, LabSlug>();
  for (const model of input.tracked) {
    if (model.offeringId !== null) {
      labByOffering.set(model.offeringId, model.labSlug);
    }
  }

  const labsToVisit = new Set<LabSlug>();
  for (const row of input.disagreements) {
    const lab = labByOffering.get(row.offeringId);
    if (lab === undefined) {
      throw new Error(`disagreement offering ${row.offeringId} has no lab`);
    }
    labsToVisit.add(lab);
  }

  for (const lab of labsToVisit) {
    const page = officialSourceForLab(lab);
    if (page === null) {
      throw new Error(`lab ${lab} has no official page`);
    }
    const rows = await tx
      .select({ id: sources.id, type: sources.type, active: sources.active })
      .from(sources)
      .where(eq(sources.url, page.url));
    if (rows.length !== 1) {
      throw new Error(`official source for ${lab} must be one row`);
    }
    const official = rows[0];
    if (official === undefined || official.type !== "official" || !official.active) {
      throw new Error(`official source for ${lab} is not an active official page`);
    }
    await tx
      .insert(fetchTriggers)
      .values({
        sourceId: official.id,
        reason: "witness_disagreement",
        createdAt: input.createdAt,
      })
      .onConflictDoNothing({
        target: fetchTriggers.sourceId,
        where: sql`${fetchTriggers.processedAt} IS NULL`,
      });
  }
}

async function recordFailure(
  db: SignalDb,
  input: { sourceUrl: string; label: string; fetchedAt: Date },
  outcome: "fetch_error" | "parse_error",
  note: string,
): Promise<WitnessSignalResult> {
  const sentence = note.trim() === "" ? `${input.label} read failed` : note.trim();
  await db.transaction(async (tx) => {
    const source = await lockWitnessSource(tx, input.sourceUrl, input.label);
    await assertReadOrder(tx, source.id, input.fetchedAt);
    await tx.insert(witnessReads).values({
      sourceId: source.id,
      fetchedAt: input.fetchedAt,
      outcome,
      note: sentence,
      seenSlugs: [],
      isBaseline: false,
    });
  });
  return { kind: outcome, note: sentence };
}

async function lockWitnessSource(tx: SignalDb, sourceUrl: string, label: string): Promise<{ id: number }> {
  await tx.insert(sources).values({ url: sourceUrl, type: "witness" }).onConflictDoNothing();

  const rows = await tx
    .select({ id: sources.id, type: sources.type })
    .from(sources)
    .where(eq(sources.url, sourceUrl))
    .for("update");
  const source = rows[0];
  if (source === undefined) {
    throw new Error(`${label} source row was not stored`);
  }
  if (source.type !== "witness") {
    throw new Error(`${label} source type is ${source.type}`);
  }
  return { id: source.id };
}

async function assertReadOrder(tx: SignalDb, sourceId: number, fetchedAt: Date): Promise<void> {
  const rows = await tx
    .select({ fetchedAt: witnessReads.fetchedAt })
    .from(witnessReads)
    .where(eq(witnessReads.sourceId, sourceId))
    .orderBy(desc(witnessReads.fetchedAt), desc(witnessReads.id))
    .limit(1);
  const latest = rows[0]?.fetchedAt;
  if (latest !== undefined && fetchedAt.getTime() < latest.getTime()) {
    throw new Error("fetchedAt is earlier than the latest witness read");
  }
}

async function latestSuccessfulRead(
  tx: SignalDb,
  sourceId: number,
): Promise<{ seenSlugs: string[] } | null> {
  const rows = await tx
    .select({ seenSlugs: witnessReads.seenSlugs })
    .from(witnessReads)
    .where(and(eq(witnessReads.sourceId, sourceId), eq(witnessReads.outcome, "ok")))
    .orderBy(desc(witnessReads.fetchedAt), desc(witnessReads.id))
    .limit(1);
  const seen = rows[0]?.seenSlugs;
  if (seen === undefined) {
    return null;
  }
  if (!Array.isArray(seen) || seen.some((slug) => typeof slug !== "string")) {
    throw new Error("witness seen_slugs is not a list of strings");
  }
  return { seenSlugs: seen };
}

async function loadCandidateSlugs(tx: SignalDb, sourceId: number): Promise<string[]> {
  const rows = await tx
    .select({ rawSlug: reviewItems.rawSlug })
    .from(reviewItems)
    .where(eq(reviewItems.sourceId, sourceId));
  return rows.map((row) => row.rawSlug);
}

async function loadPendingWitnessUntracked(
  tx: SignalDb,
  sourceId: number,
): Promise<PendingWitnessUntracked[]> {
  const rows = await tx
    .select({
      id: reviewItems.id,
      rawSlug: reviewItems.rawSlug,
      labSlug: labs.slug,
    })
    .from(reviewItems)
    .innerJoin(labs, eq(reviewItems.labId, labs.id))
    .where(
      and(
        eq(reviewItems.sourceId, sourceId),
        eq(reviewItems.status, "pending_review"),
        eq(reviewItems.kind, "untracked_model"),
      ),
    );
  return rows.map((row) => {
    if (!isLabSlug(row.labSlug)) {
      throw new Error(`lab ${row.labSlug} is not a witness lab`);
    }
    return { id: row.id, labSlug: row.labSlug, rawSlug: row.rawSlug };
  });
}

async function applyWitnessUntrackedSettlements(
  tx: SignalDb,
  settlement: WitnessUntrackedSettlement,
  reviewedAt: Date,
): Promise<void> {
  for (const row of settlement.alreadyTracked) {
    const updated = await tx
      .update(reviewItems)
      .set({
        status: "approved",
        resolvedModelId: row.modelId,
        reviewedBy: "system:already-tracked",
        reviewedAt,
        reviewNote: ALREADY_TRACKED_NOTE,
      })
      .where(
        and(
          eq(reviewItems.id, row.reviewItemId),
          eq(reviewItems.status, "pending_review"),
          eq(reviewItems.kind, "untracked_model"),
        ),
      )
      .returning({ id: reviewItems.id });
    if (updated.length !== 1) {
      throw new Error(`review item ${row.reviewItemId} is not a pending untracked model`);
    }
  }
  for (const reviewItemId of settlement.notOnModelList) {
    const updated = await tx
      .update(reviewItems)
      .set({
        status: "rejected",
        reviewedBy: "system:not-on-model-list",
        reviewedAt,
        reviewNote: NOT_ON_MODEL_LIST_NOTE,
      })
      .where(
        and(
          eq(reviewItems.id, reviewItemId),
          eq(reviewItems.status, "pending_review"),
          eq(reviewItems.kind, "untracked_model"),
        ),
      )
      .returning({ id: reviewItems.id });
    if (updated.length !== 1) {
      throw new Error(`review item ${reviewItemId} is not a pending untracked model`);
    }
  }
}

async function loadLabIds(tx: SignalDb): Promise<Map<LabSlug, number>> {
  const rows = await tx
    .select({ id: labs.id, slug: labs.slug })
    .from(labs)
    .where(inArray(labs.slug, [...WITNESS_LABS]));
  const ids = new Map<LabSlug, number>();
  for (const row of rows) {
    if (!isLabSlug(row.slug)) {
      continue;
    }
    ids.set(row.slug, row.id);
  }
  return ids;
}

async function loadTrackedModels(tx: SignalDb): Promise<TrackedWitnessModel[]> {
  const modelRows = await tx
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
  const aliasRows = await tx
    .select({ modelId: modelAliases.modelId, alias: modelAliases.alias })
    .from(modelAliases)
    .where(and(inArray(modelAliases.modelId, modelIds), eq(modelAliases.kind, "witness_slug")));
  const offeringRows = await tx
    .select({ id: offerings.id, modelId: offerings.modelId })
    .from(offerings)
    .where(
      and(
        inArray(offerings.modelId, modelIds),
        eq(offerings.platform, "official-api"),
        eq(offerings.region, "global"),
      ),
    );

  const offeringsByModel = new Map<number, number>();
  for (const offering of offeringRows) {
    if (offeringsByModel.has(offering.modelId)) {
      const model = modelRows.find((row) => row.modelId === offering.modelId);
      throw new Error(`two global official offerings for ${model?.modelSlug ?? offering.modelId}`);
    }
    offeringsByModel.set(offering.modelId, offering.id);
  }

  const offeringIds = [...offeringsByModel.values()];
  const openByOffering = new Map<number, { versionId: number; components: OpenComponent[] }>();
  if (offeringIds.length > 0) {
    const versionRows = await tx
      .select({ id: priceVersions.id, offeringId: priceVersions.offeringId })
      .from(priceVersions)
      .where(
        and(
          inArray(priceVersions.offeringId, offeringIds),
          isNull(priceVersions.lastSeenAt),
          isNull(priceVersions.retractedAt),
        ),
      );
    const versionToOffering = new Map<number, number>();
    for (const version of versionRows) {
      if (openByOffering.has(version.offeringId)) {
        const modelId = [...offeringsByModel.entries()].find(([, id]) => id === version.offeringId)?.[0];
        const model = modelRows.find((row) => row.modelId === modelId);
        throw new Error(`two open prices for ${model?.modelSlug ?? version.offeringId}`);
      }
      openByOffering.set(version.offeringId, { versionId: version.id, components: [] });
      versionToOffering.set(version.id, version.offeringId);
    }

    const versionIds = [...versionToOffering.keys()];
    if (versionIds.length > 0) {
      const componentRows = await tx
        .select({
          priceVersionId: priceComponents.priceVersionId,
          dimension: priceComponents.dimension,
          amount: priceComponents.amount,
          condition: priceComponents.condition,
        })
        .from(priceComponents)
        .where(inArray(priceComponents.priceVersionId, versionIds));
      for (const component of componentRows) {
        const offeringId = versionToOffering.get(component.priceVersionId);
        const open = offeringId === undefined ? undefined : openByOffering.get(offeringId);
        if (open === undefined) {
          throw new Error("price component has no open version");
        }
        open.components.push({
          dimension: component.dimension,
          amount: component.amount,
          condition: readCondition(component.condition),
        });
      }
    }
  }

  return modelRows.map((row) => {
    if (!isLabSlug(row.labSlug)) {
      throw new Error(`lab ${row.labSlug} is not a witness lab`);
    }
    const offeringId = offeringsByModel.get(row.modelId) ?? null;
    const open = offeringId === null ? undefined : openByOffering.get(offeringId);
    return {
      modelId: row.modelId,
      labSlug: row.labSlug,
      modelSlug: row.modelSlug,
      aliases: aliasRows.filter((alias) => alias.modelId === row.modelId).map((alias) => alias.alias),
      offeringId: open === undefined ? null : offeringId,
      openComponents: open?.components ?? [],
    };
  });
}

function readCondition(value: unknown): Condition {
  if (value === null || value === undefined) {
    return {};
  }
  if (typeof value !== "object" || Array.isArray(value)) {
    throw new Error("price condition is not an object");
  }
  const record = value as Record<string, unknown>;
  const condition: Condition = {};
  for (const [key, raw] of Object.entries(record)) {
    if (key === "longContext") {
      if (raw !== true) {
        throw new Error("price condition longContext is not true");
      }
      condition.longContext = true;
      continue;
    }
    if (
      key !== "promptTokensOver" &&
      key !== "promptTokensAtMost" &&
      key !== "promptTokensUnder" &&
      key !== "promptTokensAtLeast"
    ) {
      throw new Error(`price condition key ${key} is unknown`);
    }
    if (typeof raw !== "number" || !Number.isInteger(raw) || raw <= 0) {
      throw new Error(`price condition ${key} is not a positive whole number`);
    }
    condition[key] = raw;
  }
  return condition;
}

function isLabSlug(value: string): value is LabSlug {
  return value === "anthropic" || value === "openai" || value === "google";
}
