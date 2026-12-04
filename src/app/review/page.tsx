import type { Metadata } from "next";
import { connection } from "next/server";
import { Suspense } from "react";
import { toOfficialCandidateEntries } from "@/app/review/official-candidate-view";
import { requireAllowedReviewer } from "@/app/review/require-reviewer";
import { toReviewListEntries } from "@/app/review/review-list";
import { ReviewQueue } from "@/components/review-queue";
import { ReviewQueueSkeleton } from "@/components/page-skeletons";
import { getAppDb } from "@/server/db/app-db";
import { listPendingOfficialCandidates } from "@/server/db/repositories/official-candidates";
import { listFlaggedReviewItems } from "@/server/db/repositories/review-queue";

export const metadata: Metadata = {
  title: "Review · PriceTrail",
};

export default function ReviewPage() {
  return (
    <section className="mx-auto max-w-7xl px-4 py-12 sm:px-6 lg:px-10">
      <Suspense fallback={<ReviewQueueSkeleton />}>
        <ReviewPriceChangesLoader />
      </Suspense>
    </section>
  );
}

async function ReviewPriceChangesLoader() {
  await requireAllowedReviewer();
  await connection();
  const db = getAppDb();
  const rows = await listFlaggedReviewItems(db);
  const priceChanges = toReviewListEntries(rows);
  return (
    <Suspense
      fallback={
        <ReviewQueue
          key="review-candidates-loading"
          priceChanges={priceChanges}
          candidates={undefined}
        />
      }
    >
      <ReviewCandidatesLoader priceChanges={priceChanges} />
    </Suspense>
  );
}

async function ReviewCandidatesLoader({
  priceChanges,
}: Readonly<{
  priceChanges: ReturnType<typeof toReviewListEntries>;
}>) {
  await connection();
  const db = getAppDb();
  const candidates = await listPendingOfficialCandidates(db);
  return (
    <ReviewQueue
      key="review-candidates-ready"
      priceChanges={priceChanges}
      candidates={toOfficialCandidateEntries(candidates)}
    />
  );
}
