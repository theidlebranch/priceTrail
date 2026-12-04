import type { Metadata } from "next";
import { connection } from "next/server";
import { Suspense } from "react";
import {
  modelListQuery,
  toModelListEntries,
} from "@/app/models/model-list-entries";
import { ModelList } from "@/components/model-list";
import { ModelsPageSkeleton } from "@/components/page-skeletons";
import { getAppDb } from "@/server/db/app-db";
import { createCatalogRepository } from "@/server/db/repositories/catalog";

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
  await connection();
  const db = getAppDb();

  const rows = await createCatalogRepository(db).listModels();
  return (
    <ModelList
      key={query}
      entries={toModelListEntries(rows)}
      initialQuery={query}
    />
  );
}
