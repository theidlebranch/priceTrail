import type { Metadata } from "next";
import { connection } from "next/server";
import { Suspense } from "react";
import { parseSignalTab, signalTabUrls, toSignalsBoardView } from "@/app/review/signal-health";
import { parseBoardFilter } from "@/app/review/source-health";
import { requireAllowedReviewer } from "@/app/review/require-reviewer";
import { ReviewListPageSkeleton } from "@/components/page-skeletons";
import { SignalsSourcesBoard } from "@/components/signals-sources-board";
import { createDb } from "@/server/db/client";
import { listSignalJobs } from "@/server/db/repositories/litellm-signals";
import { listSignalSourceHealth } from "@/server/db/repositories/source-health";
import { parseDatabaseEnv } from "@/server/env";

export const metadata: Metadata = {
  title: "Signals · PriceTrail",
};

/**
 * Official model lists and witnesses. Pricing pages are on
 * /review/sources. The proxy already locks /review.
 * This page does not call publishPriceVersion(). It only reads.
 */
export default function SignalsPage({
  searchParams,
}: {
  searchParams: Promise<{ tab?: string | string[]; status?: string | string[] }>;
}) {
  return (
    <section className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-10">
      <Suspense fallback={<ReviewListPageSkeleton title="Signals" compact />}>
        <SignalsLoader searchParams={searchParams} />
      </Suspense>
    </section>
  );
}

async function SignalsLoader({
  searchParams,
}: {
  searchParams: Promise<{ tab?: string | string[]; status?: string | string[] }>;
}) {
  const query = await searchParams;
  const tabRaw = Array.isArray(query.tab) ? query.tab[0] : query.tab;
  const status = Array.isArray(query.status) ? query.status[0] : query.status;
  await connection();
  await requireAllowedReviewer();
  const { databaseUrl } = parseDatabaseEnv(process.env);
  const { db, close } = createDb(databaseUrl);
  try {
    const now = new Date();
    const tab = parseSignalTab(tabRaw);
    const urls = signalTabUrls(tab);
    const [rows, jobs] = await Promise.all([listSignalSourceHealth(db, urls), listSignalJobs(db, urls)]);
    const view = toSignalsBoardView(rows, jobs, tab, parseBoardFilter(status), now);
    return <SignalsSourcesBoard view={view} />;
  } finally {
    await close();
  }
}