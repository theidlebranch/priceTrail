import type { Metadata } from "next";
import { connection } from "next/server";
import { Suspense } from "react";
import { toSignalDetailShell } from "@/app/review/signal-health";
import { parseHistoryCursor, parseSourceId } from "@/app/review/source-health";
import {
  toSignalHistory,
  toSignalsView,
  witnessCopyForUrl,
} from "@/app/review/signals-view";
import { requireSignedInAccount } from "@/server/auth/signed-in-account";
import { WitnessHistorySkeleton } from "@/components/page-skeletons";
import { SignalDetail } from "@/components/signal-detail";
import { getAppDb } from "@/server/db/app-db";
import {
  findSignalPage,
  findSignalSource,
  listWitnessReadPage,
  type LiteLLMSignalPage,
} from "@/server/db/repositories/litellm-signals";
import {
  findSource,
  listRecentSourceChecks,
  readSourceHealthStats,
} from "@/server/db/repositories/source-health";

export const metadata: Metadata = {
  title: "Signal history · PriceTrail",
};

export default function SignalHistoryPage({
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
      <Suspense fallback={<WitnessHistorySkeleton />}>
        <SignalHistoryLoader params={params} searchParams={searchParams} />
      </Suspense>
    </section>
  );
}

async function SignalHistoryLoader({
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
  await requireSignedInAccount();
  const db = getAppDb();

  const listed = await findSignalSource(db, sourceId);
  if (listed === null) {
    throw new Error("signal disappeared before the page could read it");
  }
  const source = await findSource(db, sourceId);
  if (source === null) {
    throw new Error("signal disappeared before the page could read it");
  }
  const now = new Date();
  const [findingsPage, history, stats, recent] = await Promise.all([
    findSignalPage(db, listed.url),
    listWitnessReadPage(db, sourceId, cursor),
    readSourceHealthStats(db, sourceId),
    listRecentSourceChecks(db, sourceId),
  ]);
  const copy = witnessCopyForUrl(listed.url);
  return (
    <SignalDetail
      shell={toSignalDetailShell(
        source,
        stats,
        recent,
        now,
        detailCounts(findingsPage),
      )}
      findings={toSignalsView(findingsPage, copy)}
      history={toSignalHistory(
        history,
        sourceId,
        cursor,
        stats.firstCheckId,
        now,
      )}
    />
  );
}

function detailCounts(page: LiteLLMSignalPage) {
  return {
    disagreements: page.disagreements.length,
    untrackedModels: page.candidates.filter(
      (row) => row.kind === "untracked_model",
    ).length,
    retirements: page.candidates.filter((row) => row.kind === "retirement")
      .length,
    latestRead: page.latest?.fetchedAt ?? page.successful?.fetchedAt ?? null,
  };
}
