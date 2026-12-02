import { toModelDetailView } from "@/app/models/model-detail-view";
import {
  rewriteUnstatedLongContext,
  toPriceHistories,
  type PriceHistorySeries,
} from "@/core/pricing/price-history";
import { pricePrecisionLabel } from "@/core/pricing/precision";
import { formatUtcTimestamp, relativeTime } from "@/core/source-health";
import type { LandingPriceRead } from "@/server/db/repositories/landing-price";
import type { ModelDetailComponent } from "@/server/db/repositories/model-detail";

/**
 * Turn the landing price read into hero and receipt props.
 *
 * This file does not open a database or call new Date(). The page passes asOf.
 */

export type LandingPriceTile = {
  label: string;
  price: string;
  tone: "text-foreground" | "text-primary";
};

export type LandingPriceView =
  | { kind: "empty"; emptyText: "No prices are published yet." }
  | {
      kind: "ready";
      labName: string;
      modelName: string;
      modelHref: string;
      priceChangedLine: string;
      lastCheckedLine: string;
      sourceUrl: string;
      archiveUrl: string | null;
      archiveMissingText: "No archived snapshot.";
      fetchedAtText: string | null;
      rawContentHash: string | null;
      hashMissingText: string | null;
      inputSeries: PriceHistorySeries[];
      spotlightKind: "change" | "no_change_yet";
      intervalNote: string;
      tiles: LandingPriceTile[];
    };

const CACHE_READ = "cache_read";

export function toLandingPriceView(read: LandingPriceRead | null, asOf: Date): LandingPriceView {
  if (read === null) {
    return { kind: "empty", emptyText: "No prices are published yet." };
  }

  const detailView = toModelDetailView(read.detail, asOf);
  const offering = read.detail.offerings[0];
  if (offering === undefined) {
    throw new Error("spotlight model has no offering");
  }

  const open = offering.openVersions[0];
  if (open === undefined) {
    throw new Error("spotlight model has no open price version");
  }

  const shown = rewriteUnstatedLongContext(open.components);
  const tiles = headlineTiles(shown);
  const histories = toPriceHistories(offering.historyVersions, asOf);
  const inputSeries = histories.series.filter(
    (item) => item.id === "input" || item.id.startsWith("input:"),
  );
  const shortInput =
    inputSeries.find((item) => item.id === "input") ??
    inputSeries.find((item) => !item.id.endsWith(":longContext"));
  const chartSeries = shortInput === undefined ? [] : [shortInput];

  const spotlightPrecision = pricePrecisionLabel({
    firstSeenAt: read.meta.spotlightFirstSeenAt,
    announcedOn: null,
  });
  const priceChangedLine =
    spotlightPrecision.kind === "announced"
      ? `Effective ${spotlightPrecision.chartStart}`
      : `Changed on or before ${spotlightPrecision.chartStart}`;

  const lastCheckedLine =
    read.meta.lastCheckedAt === null
      ? "This page has not been checked yet."
      : `Last checked: ${relativeTime(read.meta.lastCheckedAt, asOf)}`;

  const intervalNote = intervalSentence(read);

  const evidence = read.meta.evidence;

  return {
    kind: "ready",
    labName: detailView.labName,
    modelName: detailView.modelName,
    modelHref: `/models/${read.labSlug}/${read.modelSlug}`,
    priceChangedLine,
    lastCheckedLine,
    sourceUrl: read.meta.sourceUrl,
    archiveUrl: evidence?.archiveUrl ?? null,
    archiveMissingText: "No archived snapshot.",
    fetchedAtText: evidence === null ? null : formatUtcTimestamp(evidence.fetchedAt),
    rawContentHash: evidence?.rawContentHash ?? null,
    hashMissingText: evidence === null ? "No content hash is stored for this price." : null,
    inputSeries: chartSeries,
    spotlightKind: read.meta.spotlightKind,
    intervalNote,
    tiles,
  };
}

function intervalSentence(read: LandingPriceRead): string {
  if (read.meta.spotlightKind === "no_change_yet") {
    return "No price change is published yet for this model. The line shows the current published price.";
  }

  const previous = read.meta.previousLastSeenAt;
  const next = read.meta.spotlightFirstSeenAt;
  if (previous === null) {
    return `We first saw the new price on or before ${formatUtcTimestamp(next)}. Unless the lab announced an exact date, that is all we can honestly claim.`;
  }

  return `We saw the old price through ${formatUtcTimestamp(previous)} and the new one on or before ${formatUtcTimestamp(next)}. Unless the lab announced an exact date, that is all we can honestly claim.`;
}

function headlineTiles(components: ModelDetailComponent[]): LandingPriceTile[] {
  const tiles: LandingPriceTile[] = [];
  const input = shortComponent(components, "input");
  const output = shortComponent(components, "output");
  const cacheRead = shortComponent(components, CACHE_READ);

  if (input !== undefined) {
    tiles.push({ label: "Input", price: dollar(input.amount), tone: "text-foreground" });
  }
  if (cacheRead !== undefined) {
    tiles.push({ label: "Cache read", price: dollar(cacheRead.amount), tone: "text-primary" });
  }
  if (output !== undefined) {
    tiles.push({ label: "Output", price: dollar(output.amount), tone: "text-foreground" });
  }
  return tiles;
}

function shortComponent(components: ModelDetailComponent[], dimension: string) {
  const matches = components.filter((component) => component.dimension === dimension);
  if (matches.length === 0) {
    return undefined;
  }
  const plain = matches.find((component) => isEmptyCondition(component.condition));
  if (plain !== undefined) {
    return plain;
  }
  const short = matches.find(
    (component) =>
      isRecord(component.condition) &&
      Object.keys(component.condition).length === 1 &&
      "promptTokensAtMost" in component.condition,
  );
  return short ?? matches[0];
}

function isEmptyCondition(condition: unknown): boolean {
  return isRecord(condition) && Object.keys(condition).length === 0;
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function dollar(amount: string): string {
  if (amount.length === 0) {
    throw new Error("amount must be a decimal string");
  }
  return `$${amount}`;
}