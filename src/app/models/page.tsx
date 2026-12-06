import type { Metadata } from "next";
import { connection } from "next/server";
import { Suspense } from "react";
import { setFollowAction } from "@/app/follows/follow-action";
import {
  modelFollowKey,
  modelListQuery,
  toModelListEntries,
} from "@/app/models/model-list-entries";
import { ModelList } from "@/components/model-list";
import { ModelsPageSkeleton } from "@/components/page-skeletons";
import { readSignedInAccountId } from "@/server/auth/signed-in-account";
import { getAppDb } from "@/server/db/app-db";
import { createCatalogRepository } from "@/server/db/repositories/catalog";
import { listFollows } from "@/server/db/repositories/follows";

export const metadata: Metadata = {
  title: "Tracked models · PriceTrail",
};

/**
 * The Suspense fallback is a still skeleton of this page (heading,
 * chips, table rows) so the layout does not jump. The loaded list
 * repeats that heading and adds the row count. The list sits in
 * Suspense so this Next.js version can render it on the request, not
 * at build time. searchParams is a Promise. The header search sends
 * `q`, and the list starts from it. There is no "use cache": a model
 * added by the seed should show up on the next visit.
 *
 * connection() runs before the database client opens. The postgres
 * driver calls Math.random() while it starts, and Next.js refuses to
 * prerender that. Waiting for a real request keeps the random value
 * out of the static shell.
 *
 * A missing database URL, a failed query, or a bad slug throws.
 * That is not an empty catalog. The empty sentence is only for a
 * query that returned no rows.
 *
 * A filled star is a model Follow only. Following a lab does not
 * follow each of its models, and it does not fill a star here.
 * This page does not call publishPriceVersion().
 */
export default function ModelsPage({
  searchParams,
}: Readonly<{
  searchParams: Promise<{ q?: string | string[] }>;
}>) {
  return (
    <section className="mx-auto max-w-[1180px] px-[22px] py-12">
      <Suspense fallback={<ModelsPageSkeleton />}>
        <ModelListLoader searchParams={searchParams} />
      </Suspense>
    </section>
  );
}

async function ModelListLoader({
  searchParams,
}: Readonly<{
  searchParams: Promise<{ q?: string | string[] }>;
}>) {
  const query = modelListQuery((await searchParams).q);
  const accountId = await readSignedInAccountId();
  await connection();
  const db = getAppDb();

  const rows = await createCatalogRepository(db).listModels();
  const followedKeys =
    accountId === null
      ? []
      : (await listFollows(db, accountId))
          .filter((row) => row.kind === "model")
          .map((row) => modelFollowKey(row.labSlug, row.modelSlug));
  return (
    <ModelList
      key={query}
      entries={toModelListEntries(rows)}
      initialQuery={query}
      signedIn={accountId !== null}
      followedKeys={followedKeys}
      followAction={setFollowAction}
    />
  );
}
