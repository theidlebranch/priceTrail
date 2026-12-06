import type { Metadata } from "next";
import { connection } from "next/server";
import { Suspense } from "react";
import { toLabRequestEntries } from "@/app/labs/lab-request-view";
import { toPriceReportEntries } from "@/app/review/price-report-view";
import { ContributionList } from "@/components/contribution-list";
import { ContributionsPageSkeleton } from "@/components/page-skeletons";
import { readSignedInAccountId } from "@/server/auth/signed-in-account";
import { getAppDb } from "@/server/db/app-db";
import { listLabRequestsForAccount } from "@/server/db/repositories/lab-requests";
import { listPriceReportsForAccount } from "@/server/db/repositories/price-reports";

export const metadata: Metadata = {
  title: "Requests · PriceTrail",
};

/**
 * Lab suggestions and price reports from the signed-in account.
 * A guest sees a sign-in line and no rows. This page only selects.
 * It does not call publishPriceVersion().
 */
export default function ContributionsPage() {
  return (
    <section className="mx-auto max-w-7xl px-4 py-12 sm:px-6 lg:px-10">
      <Suspense fallback={<ContributionsPageSkeleton />}>
        <ContributionLoader />
      </Suspense>
    </section>
  );
}

async function ContributionLoader() {
  const accountId = await readSignedInAccountId();
  if (accountId == null) {
    return <ContributionList entries={[]} priceReports={[]} signedIn={false} />;
  }

  await connection();
  const db = getAppDb();
  const rows = await listLabRequestsForAccount(db, accountId);
  const reports = await listPriceReportsForAccount(db, accountId);
  return (
    <ContributionList
      entries={toLabRequestEntries(rows)}
      priceReports={toPriceReportEntries(reports)}
      signedIn
    />
  );
}
