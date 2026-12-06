"use server";

import { refresh } from "next/cache";
import { requireAllowedReviewer } from "@/app/review/require-reviewer";
import type { DecidePriceReportState } from "@/components/price-report-list";
import { PriceReportRefusal } from "@/core/reports/price-report";
import { getAppDb } from "@/server/db/app-db";
import { decidePriceReport } from "@/server/db/repositories/price-reports";

/**
 * Accept or decline one pending price report.
 *
 * The reviewer is checked again here. A blank note writes nothing and
 * the typed note comes back. Accepting does not change the price and
 * does not call publishPriceVersion().
 */
export async function decidePriceReportAction(
  _previous: DecidePriceReportState,
  formData: FormData,
): Promise<DecidePriceReportState> {
  const reviewedBy = await requireAllowedReviewer();
  const decision = formData.get("decision");
  const note = formData.get("note");
  const rawId = formData.get("reportId");
  const typedNote = typeof note === "string" ? note : "";

  if (decision !== "accept" && decision !== "decline") {
    return { ok: false, message: "Choose accept or decline.", note: typedNote };
  }
  if (typeof rawId !== "string" || !/^[1-9][0-9]*$/.test(rawId)) {
    return { ok: false, message: "Report id must be a whole number.", note: typedNote };
  }

  const db = getAppDb();
  try {
    await decidePriceReport(db, {
      reportId: Number(rawId),
      decision,
      note: typedNote,
      reviewedBy,
      reviewedAt: new Date(),
    });
  } catch (error) {
    if (error instanceof PriceReportRefusal) {
      return { ok: false, message: decisionMessage(error.message), note: typedNote };
    }
    throw error;
  }

  refresh();
  return null;
}

function decisionMessage(message: string): string {
  if (message === "review note is empty") {
    return "Enter a note.";
  }
  if (message === "report is not waiting") {
    return "This Price report was already decided.";
  }
  if (message === "report was not found") {
    return "This Price report was not found.";
  }
  return "This Price report could not be decided.";
}
