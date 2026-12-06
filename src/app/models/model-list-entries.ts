/**
 * Turn catalog rows into the links the model list renders.
 *
 * The public address is /models/<lab slug>/<model slug>. A slash inside a
 * slug would add another path piece, so the link would miss the detail
 * route. A "#" or "?" would start a fragment or a query, so the browser
 * would open a shorter path. "." and ".." are path steps, and encoding
 * does not change them. Those slugs throw. Every other slug is encoded as
 * one path segment. Two rows with the same address would look like one
 * model. That throws too. An empty array is a real empty catalog, not an
 * error.
 */

export type ModelListRow = {
  labName: string;
  labSlug: string;
  name: string;
  slug: string;
  retiredAt: Date | null;
};

export type ModelListEntry = {
  labName: string;
  labSlug: string;
  modelName: string;
  modelSlug: string;
  href: string;
  retired: boolean;
};

/**
 * One key for a model Follow on this list.
 *
 * The form needs the raw slugs. The public link encodes them, so a
 * "#" in a slug must not be the key the page compares to listFollows.
 * A slash cannot appear in a public slug, so this join stays one pair.
 */
export function modelFollowKey(labSlug: string, modelSlug: string): string {
  return `${labSlug}/${modelSlug}`;
}

export function toModelListEntries(rows: readonly ModelListRow[]): ModelListEntry[] {
  const entries = rows.map((row) => ({
    labName: row.labName,
    labSlug: row.labSlug,
    modelName: row.name,
    modelSlug: row.slug,
    href: modelHref(row.labSlug, row.slug),
    retired: row.retiredAt !== null,
  }));

  const seen = new Set<string>();
  for (const entry of entries) {
    if (seen.has(entry.href)) {
      throw new Error(`two models share the public path ${entry.href}`);
    }
    seen.add(entry.href);
  }

  return entries;
}

export function modelHref(labSlug: string, modelSlug: string): string {
  const lab = publicSlug(labSlug, "lab");
  const model = publicSlug(modelSlug, "model");
  return `/models/${lab}/${model}`;
}

/**
 * A slug that is empty, contains "/", or is "." or ".." is not one path
 * segment. The list uses this before it builds a link. The detail page
 * uses it before it opens the database. Encoding does not fix "." or "..".
 */
export function assertPublicSlug(slug: string, kind: "lab" | "model"): void {
  if (slug.length === 0 || slug.includes("/") || slug === "." || slug === "..") {
    throw new Error(`${kind} slug is empty, contains a slash, or is "." or ".."`);
  }
}

function publicSlug(slug: string, kind: "lab" | "model"): string {
  assertPublicSlug(slug, kind);
  return encodeURIComponent(slug);
}

/**
 * The header search sends `q`. A repeated query uses the first value.
 * Blank and missing both mean no filter.
 */
export function modelListQuery(value: string | string[] | undefined): string {
  const raw = Array.isArray(value) ? value[0] : value;
  return (raw ?? "").trim();
}
