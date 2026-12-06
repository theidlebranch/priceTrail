import { and, asc, desc, eq, gte, isNull, type ExtractTablesWithRelations } from "drizzle-orm";
import type { PgTransaction } from "drizzle-orm/pg-core";
import type { PostgresJsDatabase, PostgresJsQueryResultHKT } from "drizzle-orm/postgres-js";
import {
  checkedAccountId,
  checkedClaimNote,
  checkedPriceVersionId,
  checkedPublicSlug,
  checkedReportId,
  checkedReviewNote,
  PRICE_REPORTS_PER_HOUR,
  PriceReportRefusal,
} from "@/core/reports/price-report";
import { requireInsertedRow } from "@/server/db/repositories/catalog";
import * as schema from "@/server/db/schema";
import { labs, models, offerings, priceReports, priceVersions } from "@/server/db/schema";

/**
 * Claims that one open price version is wrong.
 *
 * findOpenPriceReportTarget only selects. filePriceReport inserts one
 * pending row. decidePriceReport stamps that row accepted or declined.
 * An account may file at most five rows in the hour before requestedAt.
 * Accepting does not retract the version and does not insert a new one.
 * This file does not call publishPriceVersion().
 */

type Schema = typeof schema;

export type PriceReportDb =
  | PostgresJsDatabase<Schema>
  | PgTransaction<PostgresJsQueryResultHKT, Schema, ExtractTablesWithRelations<Schema>>;

type OpenPriceReportTarget = {
  priceVersionId: number;
  pending: boolean;
};

type StoredPriceReport = {
  id: number;
  priceVersionId: number;
  labName: string;
  modelName: string;
  firstSeenAt: Date;
  announcedOn: string | null;
  note: string;
  requestedBy: string;
  requestedAt: Date;
  status: "pending" | "accepted" | "declined";
  reviewedBy: string | null;
  reviewedAt: Date | null;
  reviewNote: string | null;
};

const reportColumns = {
  id: priceReports.id,
  priceVersionId: priceReports.priceVersionId,
  labName: labs.name,
  modelName: models.name,
  firstSeenAt: priceVersions.firstSeenAt,
  announcedOn: priceVersions.announcedOn,
  note: priceReports.note,
  requestedBy: priceReports.requestedBy,
  requestedAt: priceReports.requestedAt,
  status: priceReports.status,
  reviewedBy: priceReports.reviewedBy,
  reviewedAt: priceReports.reviewedAt,
  reviewNote: priceReports.reviewNote,
};

export async function findOpenPriceReportTarget(
  db: PriceReportDb,
  labSlug: string,
  modelSlug: string,
): Promise<OpenPriceReportTarget | null> {
  const lab = checkedPublicSlug(labSlug, "lab");
  const model = checkedPublicSlug(modelSlug, "model");
  const open = await openVersionForModel(db, lab, model);
  if (open === null) {
    return null;
  }
  const pending = await db
    .select({ id: priceReports.id })
    .from(priceReports)
    .where(and(eq(priceReports.priceVersionId, open.id), eq(priceReports.status, "pending")))
    .limit(1);
  return { priceVersionId: open.id, pending: pending.length > 0 };
}

export async function filePriceReport(
  db: PriceReportDb,
  input: {
    labSlug: string;
    modelSlug: string;
    priceVersionId: number;
    note: string;
    requestedBy: string;
    requestedAt: Date;
  },
): Promise<{ id: number }> {
  const labSlug = checkedPublicSlug(input.labSlug, "lab");
  const modelSlug = checkedPublicSlug(input.modelSlug, "model");
  const priceVersionId = checkedPriceVersionId(input.priceVersionId);
  const note = checkedClaimNote(input.note);
  const requestedBy = checkedAccountId(input.requestedBy);
  assertRealDate(input.requestedAt, "requestedAt");

  try {
    return await db.transaction(async (tx) => {
      const version = await lockedVersion(tx, priceVersionId);
      if (version === undefined || version.labSlug !== labSlug || version.modelSlug !== modelSlug) {
        throw new PriceReportRefusal("that price was not found");
      }
      if (version.region !== "global" || version.retractedAt !== null || version.lastSeenAt !== null) {
        throw new PriceReportRefusal("that price is not the open price");
      }

      const windowStart = new Date(input.requestedAt.getTime() - 60 * 60 * 1000);
      const recent = await tx
        .select({ id: priceReports.id })
        .from(priceReports)
        .where(and(eq(priceReports.requestedBy, requestedBy), gte(priceReports.requestedAt, windowStart)))
        .limit(PRICE_REPORTS_PER_HOUR);
      if (recent.length >= PRICE_REPORTS_PER_HOUR) {
        throw new PriceReportRefusal("too many reports");
      }

      const pending = await tx
        .select({ id: priceReports.id })
        .from(priceReports)
        .where(and(eq(priceReports.priceVersionId, priceVersionId), eq(priceReports.status, "pending")))
        .for("update");
      if (pending.length > 0) {
        throw new PriceReportRefusal("that price already has a report");
      }

      const rows = await tx
        .insert(priceReports)
        .values({
          priceVersionId,
          note,
          requestedBy,
          requestedAt: input.requestedAt,
        })
        .returning({ id: priceReports.id });
      return requireInsertedRow(rows, "filePriceReport");
    });
  } catch (error) {
    if (sqlState(error) === "23505") {
      throw new PriceReportRefusal("that price already has a report");
    }
    throw error;
  }
}

export async function listPendingPriceReports(db: PriceReportDb): Promise<StoredPriceReport[]> {
  return db
    .select(reportColumns)
    .from(priceReports)
    .innerJoin(priceVersions, eq(priceVersions.id, priceReports.priceVersionId))
    .innerJoin(offerings, eq(offerings.id, priceVersions.offeringId))
    .innerJoin(models, eq(models.id, offerings.modelId))
    .innerJoin(labs, eq(labs.id, models.labId))
    .where(eq(priceReports.status, "pending"))
    .orderBy(asc(priceReports.requestedAt), asc(priceReports.id));
}

export async function listPriceReportsForAccount(
  db: PriceReportDb,
  requestedBy: string,
): Promise<StoredPriceReport[]> {
  const accountId = checkedAccountId(requestedBy);
  return db
    .select(reportColumns)
    .from(priceReports)
    .innerJoin(priceVersions, eq(priceVersions.id, priceReports.priceVersionId))
    .innerJoin(offerings, eq(offerings.id, priceVersions.offeringId))
    .innerJoin(models, eq(models.id, offerings.modelId))
    .innerJoin(labs, eq(labs.id, models.labId))
    .where(eq(priceReports.requestedBy, accountId))
    .orderBy(desc(priceReports.requestedAt), desc(priceReports.id));
}

export async function decidePriceReport(
  db: PriceReportDb,
  input: {
    reportId: number;
    decision: "accept" | "decline";
    note: string;
    reviewedBy: string;
    reviewedAt: Date;
  },
): Promise<void> {
  const reportId = checkedReportId(input.reportId);
  const note = checkedReviewNote(input.note);
  const reviewedBy = checkedAccountId(input.reviewedBy);
  assertRealDate(input.reviewedAt, "reviewedAt");

  await db.transaction(async (tx) => {
    const rows = await tx
      .select({ id: priceReports.id, status: priceReports.status })
      .from(priceReports)
      .where(eq(priceReports.id, reportId))
      .for("update");
    const row = rows[0];
    if (row === undefined) {
      throw new PriceReportRefusal("report was not found");
    }
    if (row.status !== "pending") {
      throw new PriceReportRefusal("report is not waiting");
    }

    await tx
      .update(priceReports)
      .set({
        status: input.decision === "accept" ? "accepted" : "declined",
        reviewedBy,
        reviewedAt: input.reviewedAt,
        reviewNote: note,
      })
      .where(and(eq(priceReports.id, reportId), eq(priceReports.status, "pending")));
  });
}

async function openVersionForModel(
  db: PriceReportDb,
  labSlug: string,
  modelSlug: string,
): Promise<{ id: number } | null> {
  const rows = await db
    .select({ id: priceVersions.id })
    .from(priceVersions)
    .innerJoin(offerings, eq(offerings.id, priceVersions.offeringId))
    .innerJoin(models, eq(models.id, offerings.modelId))
    .innerJoin(labs, eq(labs.id, models.labId))
    .where(
      and(
        eq(labs.slug, labSlug),
        eq(models.slug, modelSlug),
        eq(offerings.region, "global"),
        isNull(priceVersions.lastSeenAt),
        isNull(priceVersions.retractedAt),
      ),
    );
  if (rows.length === 0) {
    return null;
  }
  if (rows.length > 1) {
    throw new Error("offering has more than one open price version");
  }
  const row = rows[0];
  if (row === undefined) {
    return null;
  }
  return row;
}

async function lockedVersion(db: PriceReportDb, priceVersionId: number) {
  const rows = await db
    .select({
      id: priceVersions.id,
      lastSeenAt: priceVersions.lastSeenAt,
      retractedAt: priceVersions.retractedAt,
      region: offerings.region,
      labSlug: labs.slug,
      modelSlug: models.slug,
    })
    .from(priceVersions)
    .innerJoin(offerings, eq(offerings.id, priceVersions.offeringId))
    .innerJoin(models, eq(models.id, offerings.modelId))
    .innerJoin(labs, eq(labs.id, models.labId))
    .where(eq(priceVersions.id, priceVersionId))
    .for("update");
  return rows[0];
}

function assertRealDate(value: Date, label: string): void {
  if (!(value instanceof Date) || Number.isNaN(value.getTime())) {
    throw new Error(`${label} is not a real date`);
  }
}

function sqlState(error: unknown): string | undefined {
  if (error && typeof error === "object" && "code" in error && typeof error.code === "string") {
    return error.code;
  }
  if (error instanceof Error && "cause" in error) {
    return sqlState(error.cause);
  }
  return undefined;
}
