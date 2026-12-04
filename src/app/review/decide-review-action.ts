"use server";

import { refresh } from "next/cache";
import {
  readDecisionForm,
  refusedReview,
  type DecideReviewFormState,
} from "@/app/review/decision-form";
import {
  alertsAfterPublishedPrice,
  noPriceAlerts,
  postReviewPriceAlerts,
} from "@/app/review/published-price-alerts";
import { requireAllowedReviewer } from "@/app/review/require-reviewer";
import { ReviewRefusal } from "@/core/review/confirm-price";
import { getAppDb } from "@/server/db/app-db";
import { decideReviewItem } from "@/server/review/decide-review-item";

/**
 * Confirm or reject the item in the form.
 *
 * The page lock is not enough: this request can be sent without the
 * form. The reviewer is checked again here. The note, the id, and the
 * prices are read on the server. The browser does not send a price.
 *
 * A refusal is a sentence for the form, plus the note the reviewer
 * typed. A missing database still throws. refresh() asks Next.js to
 * render this page again, so a finished item drops the buttons. An
 * action that does not ask is not re-rendered.
 *
 * A published price tells the site-wide Discord and Slack webhooks,
 * the site inbox, and the people who follow that model or its lab,
 * after the database connection is closed. Follow mail uses the
 * address stored on the account. The same price, a rejection, and a
 * refusal stay quiet. A failed post does not undo the price.
 */
export async function decideReviewAction(
  _previous: DecideReviewFormState,
  formData: FormData,
): Promise<DecideReviewFormState> {
  const reviewedBy = await requireAllowedReviewer();
  let fields;
  try {
    fields = readDecisionForm(formData);
  } catch (error) {
    if (error instanceof ReviewRefusal) {
      return refusedReview(error.message, formData);
    }
    throw error;
  }

  const db = getAppDb();
  let alerts = noPriceAlerts;
  try {
    const result = await decideReviewItem(db, {
      observationItemId: fields.observationItemId,
      decision: fields.decision,
      note: fields.note,
      reviewedBy,
      reviewedAt: new Date(),
    });
    if (result.decision === "confirmed" && result.published) {
      alerts = await alertsAfterPublishedPrice(db, {
        labSlug: result.labSlug,
        modelSlug: result.modelSlug,
      });
    }
  } catch (error) {
    if (error instanceof ReviewRefusal) {
      return refusedReview(error.message, formData);
    }
    throw error;
  }

  await postReviewPriceAlerts(alerts, process.env);
  refresh();
  return null;
}