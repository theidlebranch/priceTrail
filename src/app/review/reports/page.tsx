import type { Metadata } from "next";
import { connection } from "next/server";
import { Suspense } from "react";
import { toPriceReportEntries } from "@/app/review/price-report-view";
import { decidePriceReportAction } from "@/app/review/decide-price-report-action";
import { requireAllowedReviewer } from "@/app/review/require-reviewer";
import { PriceReportsPageSkeleton } from "@/components/page-skeletons";
import { PriceReportList } from "@/components/price-report-list";
import { getAppDb } from "@/server/db/app-db";
import { listPendingPriceReports } from "@/server/db/repositories/price-reports";

export const metadata: Metadata = {
  title: "Price reports · PriceTrail",
};

/**
 * Pending claims that a published price is wrong. Accept and decline
 * need a note. Accepting does not call publishPriceVersion().
 */
export default function PriceReportsPage() {
  return (
    <section className="mx-auto max-w-7xl px-4 py-12 sm:px-6 lg:px-10">
      <Suspense fallback={<PriceReportsPageSkeleton />}>
        <PriceReportLoader />
      </Suspense>
    </section>
  );
}

async function PriceReportLoader() {
  await connection();
  await requireAllowedReviewer();
  const db = getAppDb();
  const rows = await listPendingPriceReports(db);
  return <PriceReportList entries={toPriceReportEntries(rows)} action={decidePriceReportAction} />;
}
