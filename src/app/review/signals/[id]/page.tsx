import type { Metadata } from "next";
import { connection } from "next/server";
import { Suspense } from "react";
import { toSignalDetailShell } from "@/app/review/signal-health";
import { parseHistoryCursor, parseSourceId } from "@/app/review/source-health";
import { toSignalHistory, toSignalsView, witnessCopyForUrl } from "@/app/review/signals-view";
import { requireAllowedReviewer } from "@/app/review/require-reviewer";
import { decideCandidateAction } from "@/app/review/decide-candidate-action";
import { WitnessHistorySkeleton } from "@/components/page-skeletons";
import { SignalDetail } from "@/components/signal-detail";
import { createDb } from "@/server/db/client";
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
import { parseDatabaseEnv } from "@/server/env";

export const metadata: Metadata = {
  title: "Signal history · PriceTrail",
};

/**
 * One model list or witness. params and searchParams are Promises in this
 * Next.js version. connection() runs before the database opens.
 * This page only reads. It does not call publishPriceVersion().
 */
export default function SignalHistoryPage({
  params,
  searchParams,
}: {
  params: Promise<{ id: string }>;
  searchParams: Promise<{ before?: string | string[]; beforeId?: string | string[] }>;
}) {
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
}: {
  params: Promise<{ id: string }>;
  searchParams: Promise<{ before?: string | string[]; beforeId?: string | string[] }>;
}) {
  const { id } = await params;
  const query = await searchParams;
  const before = Array.isArray(query.before) ? query.before[0] : query.before;
  const beforeId = Array.isArray(query.beforeId) ? query.beforeId[0] : query.beforeId;
  await connection();
  const sourceId = parseSourceId(id);
  const cursor = parseHistoryCursor(before, beforeId);
  await requireAllowedReviewer();
  const { databaseUrl } = parseDatabaseEnv(process.env);
  const { db, close } = createDb(databaseUrl);

  try {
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
        shell={toSignalDetailShell(source, stats, recent, now, detailCounts(findingsPage))}
        findings={toSignalsView(findingsPage, copy)}
        history={toSignalHistory(history, sourceId, cursor, stats.firstCheckId, now)}
        action={decideCandidateAction}
      />
    );
  } finally {
    await close();
  }
}

function detailCounts(page: LiteLLMSignalPage) {
  return {
    disagreements: page.disagreements.length,
    untrackedModels: page.candidates.filter((row) => row.kind === "untracked_model").length,
    retirements: page.candidates.filter((row) => row.kind === "retirement").length,
    missing: page.signals.filter((row) => row.kind === "missing").length,
    latestRead: page.latest?.fetchedAt ?? page.successful?.fetchedAt ?? null,
  };
}