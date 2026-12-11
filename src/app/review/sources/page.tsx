import type { Metadata } from "next";
import { connection } from "next/server";
import { Suspense } from "react";
import {
  parseBoardFilter,
  toSourceBoardView,
} from "@/app/review/source-health";
import { requireSignedInAccount } from "@/server/auth/signed-in-account";
import { ReviewListPageSkeleton } from "@/components/page-skeletons";
import { SourcesBoard } from "@/components/source-health/sources-board";
import { getAppDb } from "@/server/db/app-db";
import { listSourceHealth } from "@/server/db/repositories/source-health";
import { officialSourceUrls } from "@/server/pipeline/scheduled-visit";

export const metadata: Metadata = {
  title: "Sources · PriceTrail",
};

export default function SourceHealthPage({
  searchParams,
}: Readonly<{
  searchParams: Promise<{ status?: string | string[] }>;
}>) {
  return (
    <section className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-10">
      <Suspense fallback={<ReviewListPageSkeleton title="Sources" />}>
        <SourceHealthLoader searchParams={searchParams} />
      </Suspense>
    </section>
  );
}

async function SourceHealthLoader({
  searchParams,
}: Readonly<{
  searchParams: Promise<{ status?: string | string[] }>;
}>) {
  const query = await searchParams;
  const status = Array.isArray(query.status) ? query.status[0] : query.status;
  await connection();
  await requireSignedInAccount();
  const db = getAppDb();

    const rows = (await listSourceHealth(db)).filter(
      (row) => row.type === "official",
    );
    const now = new Date();
    return (
      <SourcesBoard
        view={toSourceBoardView(
          rows,
          officialSourceUrls(),
          parseBoardFilter(status),
          now,
        )}
      />
    );
}
