import type { Metadata } from "next";
import { connection } from "next/server";
import { Suspense } from "react";
import {
  parseBoardFilter,
  toSourceBoardView,
} from "@/app/review/source-health";
import { requireAllowedReviewer } from "@/app/review/require-reviewer";
import { ReviewListPageSkeleton } from "@/components/page-skeletons";
import { SourcesBoard } from "@/components/source-health/sources-board";
import { createDb } from "@/server/db/client";
import { listSourceHealth } from "@/server/db/repositories/source-health";
import { parseDatabaseEnv } from "@/server/env";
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
  await requireAllowedReviewer();
  const { databaseUrl } = parseDatabaseEnv(process.env);
  const { db, close } = createDb(databaseUrl);

  try {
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
  } finally {
    await close();
  }
}
