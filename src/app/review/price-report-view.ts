import { pricePrecisionLabel } from "@/core/pricing/precision";
import { formatUtcCompact } from "@/core/source-health";

/**
 * Turn stored price reports into the sentences the pages render.
 *
 * A pending row is waiting. An accepted row did not change the price.
 * A declined row stays declined. A bad status, a blank name, or a
 * bad time throws. This file does not open a database.
 */

type PriceReportRow = {
  id: number;
  labName: string;
  modelName: string;
  firstSeenAt: Date;
  announcedOn: string | null;
  note: string;
  requestedBy: string;
  requestedAt: Date;
  status: "pending" | "accepted" | "declined";
  reviewNote: string | null;
};

export type PriceReportEntry = {
  id: number;
  labName: string;
  modelName: string;
  dateLine: string;
  note: string;
  requestedBy: string;
  requestedAtText: string;
  statusLabel: string;
  reviewNote: string | null;
};

export function toPriceReportEntries(rows: readonly PriceReportRow[]): PriceReportEntry[] {
  return rows.map((row) => {
    const labName = row.labName.trim();
    const modelName = row.modelName.trim();
    const note = row.note.trim();
    if (labName.length === 0 || modelName.length === 0) {
      throw new Error("lab or model name is empty");
    }
    if (note.length === 0) {
      throw new Error("claim note is empty");
    }
    if (!Number.isInteger(row.id) || row.id <= 0) {
      throw new Error("report id must be a whole number");
    }
    if (row.requestedBy.trim().length === 0) {
      throw new Error("account id is missing");
    }
    const stamp = formatUtcCompact(row.requestedAt);
    return {
      id: row.id,
      labName,
      modelName,
      dateLine: priceVersionDateLine(row.firstSeenAt, row.announcedOn),
      note,
      requestedBy: row.requestedBy,
      requestedAtText: `${stamp.short} UTC`,
      statusLabel: statusLabel(row.status),
      reviewNote: row.reviewNote,
    };
  });
}

export function priceReportCountLabel(count: number): string {
  return count === 1 ? "1 waiting" : `${count} waiting`;
}

/**
 * The same day line the model page uses for one price version.
 * Announced names the source day and the day we first saw it.
 * Observed only knows the first fetch.
 */
function priceVersionDateLine(firstSeenAt: Date, announcedOn: string | null): string {
  if (!(firstSeenAt instanceof Date) || Number.isNaN(firstSeenAt.getTime())) {
    throw new Error("firstSeenAt must be a valid date");
  }
  const precision = pricePrecisionLabel({ firstSeenAt, announcedOn });
  if (precision.kind === "observed") {
    return `Changed on or before ${precision.chartStart}.`;
  }
  const firstSeen = pricePrecisionLabel({ firstSeenAt, announcedOn: null });
  return `Announced for ${precision.chartStart}. First seen ${firstSeen.chartStart}.`;
}

function statusLabel(status: PriceReportRow["status"]): string {
  switch (status) {
    case "pending":
      return "Waiting for a reviewer.";
    case "accepted":
      return "Accepted. The published price was not changed.";
    case "declined":
      return "Declined.";
    default: {
      const unknown: never = status;
      throw new Error(`report status is unknown: ${unknown}`);
    }
  }
}
