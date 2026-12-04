import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { connection } from "next/server";
import { Suspense } from "react";
import { ReviewHistorySkeleton } from "@/components/page-skeletons";
import {
  parseHistoryCursor,
  parseSourceId,
  toSourceDetailView,
} from "@/app/review/source-health";
import { requireAllowedReviewer } from "@/app/review/require-reviewer";
import { SourceDetail } from "@/components/source-health/source-detail";
import { createDb } from "@/server/db/client";
import {
  findSource,
  listRecentSourceChecks,
  listSourceCheckPage,
  listSourceObservationRefs,
  readSourceHealthStats,
} from "@/server/db/repositories/source-health";
import { parseDatabaseEnv } from "@/server/env";
import { sourceUsesWitnessReads } from "@/server/sources/official-model-list";

export const metadata: Metadata = {
  title: "Source history · PriceTrail",
};

export default function SourceHistoryPage({
  params,
  searchParams,
}: Readonly<{
  params: Promise<{ id: string }>;
  searchParams: Promise<{
    before?: string | string[];
    beforeId?: string | string[];
  }>;
}>) {
  return (
    <section className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-10">
      <Suspense fallback={<ReviewHistorySkeleton title="Source history" />}>
        <SourceHistoryLoader params={params} searchParams={searchParams} />
      </Suspense>
    </section>
  );
}

async function SourceHistoryLoader({
  params,
  searchParams,
}: Readonly<{
  params: Promise<{ id: string }>;
  searchParams: Promise<{
    before?: string | string[];
    beforeId?: string | string[];
  }>;
}>) {
  const { id } = await params;
  const query = await searchParams;
  const before = Array.isArray(query.before) ? query.before[0] : query.before;
  const beforeId = Array.isArray(query.beforeId)
    ? query.beforeId[0]
    : query.beforeId;
  await connection();
  const sourceId = parseSourceId(id);
  const cursor = parseHistoryCursor(before, beforeId);
  await requireAllowedReviewer();
  const { databaseUrl } = parseDatabaseEnv(process.env);
  const { db, close } = createDb(databaseUrl);

  try {
    const source = await findSource(db, sourceId);
    if (source === null) {
      throw new Error("source disappeared before the page could read it");
    }
    if (sourceUsesWitnessReads(source.type, source.url)) {
      redirect(`/review/signals/${sourceId}`);
    }
    if (source.type !== "official") {
      throw new Error(`source type ${source.type} is not a pricing page`);
    }
    const now = new Date();
    const [stats, recent, page, observations] = await Promise.all([
      readSourceHealthStats(db, sourceId),
      listRecentSourceChecks(db, sourceId),
      listSourceCheckPage(db, sourceId, cursor),
      listSourceObservationRefs(db, sourceId),
    ]);
    return (
      <SourceDetail
        view={toSourceDetailView(
          source,
          stats,
          recent,
          page,
          observations,
          now,
        )}
      />
    );
  } finally {
    await close();
  }
}
