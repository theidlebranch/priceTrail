import type { Metadata } from "next";
import { connection } from "next/server";
import { Suspense } from "react";
import { toLabRequestEntries } from "@/app/labs/lab-request-view";
import { decideLabRequestAction } from "@/app/review/decide-lab-request-action";
import { requireAllowedReviewer } from "@/app/review/require-reviewer";
import { LabRequestList } from "@/components/lab-request-list";
import { RequestsPageSkeleton } from "@/components/page-skeletons";
import { getAppDb } from "@/server/db/app-db";
import { listPendingLabRequests } from "@/server/db/repositories/lab-requests";

export const metadata: Metadata = {
  title: "Requests · PriceTrail",
};

export default function ReviewRequestsPage() {
  return (
    <section className="mx-auto max-w-7xl px-4 py-12 sm:px-6 lg:px-10">
      <Suspense fallback={<RequestsPageSkeleton />}>
        <RequestListLoader />
      </Suspense>
    </section>
  );
}

async function RequestListLoader() {
  await connection();
  await requireAllowedReviewer();
  const db = getAppDb();

  const rows = await listPendingLabRequests(db);
  return (
    <LabRequestList
      entries={toLabRequestEntries(rows)}
      action={decideLabRequestAction}
    />
  );
}
