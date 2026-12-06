"use server";

import { refresh } from "next/cache";
import type { FilePriceReportState } from "@/components/report-price-dialog";
import {
  claimNoteFromFields,
  PriceReportRefusal,
  priceReportFileField,
  priceReportFileMessage,
} from "@/core/reports/price-report";
import { readSignedInAccountId } from "@/server/auth/signed-in-account";
import { getAppDb } from "@/server/db/app-db";
import { filePriceReport } from "@/server/db/repositories/price-reports";

/**
 * Store one claim that the open price on this model page is wrong.
 *
 * The dialog fields become one note. A guest, a blank claim, a bad
 * link, a closed price, a second pending copy, or a sixth report in
 * an hour writes nothing. This does not call publishPriceVersion().
 */
export async function filePriceReportAction(
  _previous: FilePriceReportState,
  formData: FormData,
): Promise<FilePriceReportState> {
  const accountId = await readSignedInAccountId();
  if (accountId == null) {
    return { ok: false, message: priceReportFileMessage("account id is missing"), field: null };
  }

  const labSlug = formData.get("labSlug");
  const modelSlug = formData.get("modelSlug");
  const rawId = formData.get("priceVersionId");
  if (typeof labSlug !== "string" || typeof modelSlug !== "string") {
    return { ok: false, message: priceReportFileMessage("that price was not found"), field: null };
  }
  if (typeof rawId !== "string" || !/^[1-9][0-9]*$/.test(rawId)) {
    return { ok: false, message: priceReportFileMessage("that price was not found"), field: null };
  }

  let note: string;
  try {
    note = claimNoteFromFields({
      components: formData
        .getAll("components")
        .filter((value): value is string => typeof value === "string"),
      sourceUrl: readText(formData, "sourceUrl"),
      details: readText(formData, "details"),
    });
  } catch (error) {
    if (error instanceof PriceReportRefusal) {
      return refusalState(error.message);
    }
    throw error;
  }

  const db = getAppDb();
  try {
    await filePriceReport(db, {
      labSlug,
      modelSlug,
      priceVersionId: Number(rawId),
      note,
      requestedBy: accountId,
      requestedAt: new Date(),
    });
  } catch (error) {
    if (error instanceof PriceReportRefusal) {
      return refusalState(error.message);
    }
    throw error;
  }

  refresh();
  return { ok: true };
}

function readText(formData: FormData, name: string): string {
  const value = formData.get(name);
  return typeof value === "string" ? value : "";
}

function refusalState(code: string): FilePriceReportState {
  return {
    ok: false,
    message: priceReportFileMessage(code),
    field: priceReportFileField(code),
  };
}
