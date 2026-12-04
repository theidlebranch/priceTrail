import type { Metadata } from "next";
import { connection } from "next/server";
import { Suspense } from "react";
import { toReviewDetailView } from "@/app/review/review-detail";
import { parseReviewItemId } from "@/app/review/review-list";
import { requireAllowedReviewer } from "@/app/review/require-reviewer";
import { ReviewDetail } from "@/components/review-detail";
import { ReviewDetailSkeleton } from "@/components/page-skeletons";
import { getAppDb } from "@/server/db/app-db";
import { findReviewItem } from "@/server/db/repositories/review-queue";

export const metadata: Metadata = {
  title: "Review item · PriceTrail",
};

export default function ReviewItemPage({
  params,
}: Readonly<{ params: Promise<{ id: string }> }>) {
  return (
    <section className="mx-auto max-w-7xl px-4 py-12 sm:px-6 lg:px-10">
      <Suspense fallback={<ReviewDetailSkeleton />}>
        <ReviewItemLoader params={params} />
      </Suspense>
    </section>
  );
}

async function ReviewItemLoader({
  params,
}: Readonly<{
  params: Promise<{ id: string }>;
}>) {
  const { id } = await params;
  await connection();
  const itemId = parseReviewItemId(id);
  await requireAllowedReviewer();
  const db = getAppDb();

  const row = await findReviewItem(db, itemId);
  if (row === null) {
    throw new Error("review item disappeared before the page could read it");
  }
  return <ReviewDetail view={toReviewDetailView(row)} />;
}
