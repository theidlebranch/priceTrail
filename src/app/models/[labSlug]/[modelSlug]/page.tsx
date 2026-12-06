import type { Metadata } from "next";
import { connection } from "next/server";
import { Suspense } from "react";
import { setFollowAction } from "@/app/follows/follow-action";
import { filePriceReportAction } from "@/app/models/file-price-report-action";
import { toModelDetailView } from "@/app/models/model-detail-view";
import { assertPublicSlug } from "@/app/models/model-list-entries";
import { ModelDetail } from "@/components/model-detail";
import { ModelDetailSkeleton } from "@/components/page-skeletons";
import { readSignedInAccountId } from "@/server/auth/signed-in-account";
import { getAppDb } from "@/server/db/app-db";
import { listFollows } from "@/server/db/repositories/follows";
import { findModelDetail } from "@/server/db/repositories/model-detail";
import { findOpenPriceReportTarget } from "@/server/db/repositories/price-reports";

export const metadata: Metadata = {
  title: "Model · PriceTrail",
};

/**
 * params is a Promise in this Next.js version. It is awaited inside
 * Suspense, not in this component. Reading it here counts as runtime
 * data during prerender, and Next.js blocks the page.
 *
 * The heading comes from the database, so it sits inside Suspense with
 * the loader. There is no "use cache": a newly published price should
 * show up on the next visit.
 *
 * A slug that is empty, contains a slash, or is "." or ".." throws
 * before the database opens. That is bad data, not a missing model.
 * An unknown lab or model is an HTTP 404 from src/proxy.ts, before
 * this page renders. If that row is gone by the time this loader reads
 * it, the read failed and this function throws. A failed query, or two
 * current prices, still throws. The empty sentence is only for a model
 * that exists and has no open price.
 *
 * connection() runs before the database client opens, for the same
 * reason as the model list: the postgres driver calls Math.random()
 * while it starts, and Next.js refuses to prerender that.
 */
export default function ModelDetailPage({
  params,
}: Readonly<{
  params: Promise<{ labSlug: string; modelSlug: string }>;
}>) {
  return (
    <section className="mx-auto max-w-7xl px-4 py-12 sm:px-6 lg:px-10">
      <Suspense fallback={<ModelDetailSkeleton />}>
        <ModelDetailLoader params={params} />
      </Suspense>
    </section>
  );
}

async function ModelDetailLoader({
  params,
}: Readonly<{
  params: Promise<{ labSlug: string; modelSlug: string }>;
}>) {
  const { labSlug, modelSlug } = await params;
  await connection();
  assertPublicSlug(labSlug, "lab");
  assertPublicSlug(modelSlug, "model");
  const accountId = await readSignedInAccountId();
  const db = getAppDb();

  const row = await findModelDetail(db, labSlug, modelSlug);
  if (row === null) {
    throw new Error("tracked model disappeared before the page could read it");
  }
  const followed =
    accountId !== null &&
    (await listFollows(db, accountId)).some(
      (item) =>
        item.kind === "model" &&
        item.labSlug === labSlug &&
        item.modelSlug === modelSlug,
    );
  const reportTarget = await findOpenPriceReportTarget(db, labSlug, modelSlug);
  // asOf is this request. The chart function does not read the clock itself,
  // so a test can pass a fixed day and the open line still has an end.
  return (
    <ModelDetail
      view={toModelDetailView(row, new Date())}
      follow={{
        signedIn: accountId !== null,
        followed,
        labSlug,
        modelSlug,
        action: setFollowAction,
      }}
      report={{
        signedIn: accountId !== null,
        labSlug,
        modelSlug,
        priceVersionId: reportTarget?.priceVersionId ?? null,
        pending: reportTarget?.pending ?? false,
        action: filePriceReportAction,
      }}
    />
  );
}
