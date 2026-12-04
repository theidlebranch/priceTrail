import type { Metadata } from "next";
import { connection } from "next/server";
import { Suspense } from "react";
import {
  parseOfficialCandidateId,
  toOfficialCandidateDetail,
} from "@/app/review/official-candidate-view";
import { requireAllowedReviewer } from "@/app/review/require-reviewer";
import { OfficialCandidateDetail } from "@/components/official-candidate-detail";
import { ReviewDetailSkeleton } from "@/components/page-skeletons";
import { getAppDb } from "@/server/db/app-db";
import { findOfficialCandidate } from "@/server/db/repositories/official-candidates";

export const metadata: Metadata = {
  title: "New model · PriceTrail",
};

export default function OfficialCandidatePage({
  params,
}: Readonly<{
  params: Promise<{ id: string }>;
}>) {
  return (
    <section className="mx-auto max-w-7xl px-4 py-12 sm:px-6 lg:px-10">
      <Suspense fallback={<ReviewDetailSkeleton />}>
        <OfficialCandidateLoader params={params} />
      </Suspense>
    </section>
  );
}

async function OfficialCandidateLoader({
  params,
}: Readonly<{
  params: Promise<{ id: string }>;
}>) {
  const { id } = await params;
  await connection();
  const candidateId = parseOfficialCandidateId(id);
  await requireAllowedReviewer();
  const db = getAppDb();

  const row = await findOfficialCandidate(db, candidateId);
  if (row === null) {
    throw new Error(
      "official candidate disappeared before the page could read it",
    );
  }
  return (
    <OfficialCandidateDetail
      view={toOfficialCandidateDetail(row, new Date())}
    />
  );
}
