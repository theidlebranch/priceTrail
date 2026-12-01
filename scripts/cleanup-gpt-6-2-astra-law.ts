/**
 * One-off: reject false Absence 843 and remove witness-only gpt-6.2-astra-law.
 * Run once: pnpm exec tsx --env-file=.env scripts/cleanup-gpt-6-2-astra-law.ts
 */
import { eq } from "drizzle-orm";
import { createDb } from "@/server/db/client";
import { parseDatabaseEnv } from "@/server/env";
import {
  modelAliases,
  modelSignals,
  models,
  offerings,
  reviewItems,
} from "@/server/db/schema";

const ABSENCE_ITEM_ID = 843;
const MODEL_ID = 2086;
const SLUG = "gpt-6.2-astra-law";
const NOTE =
  "Still on OpenAI legal model configurations table. Standard parser does not track grouped configs yet.";

async function main() {
  const { databaseUrl } = parseDatabaseEnv(process.env);
  const { db, close } = createDb(databaseUrl);

  try {
    await db.transaction(async (tx) => {
      const absence = await tx
        .select({ id: reviewItems.id, status: reviewItems.status, rawSlug: reviewItems.rawSlug })
        .from(reviewItems)
        .where(eq(reviewItems.id, ABSENCE_ITEM_ID))
        .limit(1);
      const row = absence[0];
      if (row === undefined) {
        throw new Error(`review item ${ABSENCE_ITEM_ID} missing`);
      }
      if (row.rawSlug !== SLUG) {
        throw new Error(`review item ${ABSENCE_ITEM_ID} is ${row.rawSlug}, not ${SLUG}`);
      }
      if (row.status === "pending_review") {
        await tx
          .update(reviewItems)
          .set({
            status: "rejected",
            reviewedBy: "system:specialized-config-cleanup",
            reviewedAt: new Date(),
            reviewNote: NOTE,
          })
          .where(eq(reviewItems.id, ABSENCE_ITEM_ID));
      }

      const model = await tx.select({ id: models.id, slug: models.slug }).from(models).where(eq(models.id, MODEL_ID)).limit(1);
      if (model[0] === undefined) {
        console.log("model already removed");
        return;
      }
      if (model[0].slug !== SLUG) {
        throw new Error(`model ${MODEL_ID} is ${model[0].slug}`);
      }

      await tx
        .update(reviewItems)
        .set({ resolvedModelId: null })
        .where(eq(reviewItems.resolvedModelId, MODEL_ID));

      await tx.delete(modelSignals).where(eq(modelSignals.modelId, MODEL_ID));
      await tx.delete(modelAliases).where(eq(modelAliases.modelId, MODEL_ID));
      await tx.delete(offerings).where(eq(offerings.modelId, MODEL_ID));
      await tx.delete(models).where(eq(models.id, MODEL_ID));
    });
    console.log("cleanup done");
  } finally {
    await close();
  }
}

main().catch((error) => {
  console.error(error);
  process.exit(1);
});