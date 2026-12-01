import { formatUtcCompact } from "@/core/source-health";
import {
  toSourceBoardView,
  toSourceDetailView,
  type BoardEntry,
  type BoardFilter,
  type TimedLabel,
} from "@/app/review/source-health";
import { tally, witnessCopyForUrl } from "@/app/review/signals-view";
import type { SourceCheckRow, SourceHealthRow, SourceHealthStats, SourceSummary } from "@/server/db/repositories/source-health";
import { SIGNAL_JOB_URLS, type SignalJobRow } from "@/server/db/repositories/litellm-signals";
import type { SourceObservationRef } from "@/server/db/repositories/source-health";
import { isOfficialModelListUrl, sourceUsesWitnessReads } from "@/server/sources/official-model-list";

/**
 * View builders for /review/signals. Pricing pages stay on /review/sources.
 * This file does not open a database.
 */

export type SignalTab = "lists" | "witnesses";

export type SignalListEntry = BoardEntry & {
  title: string;
  countsLine: string | null;
};

export type SignalsBoardView = {
  tab: SignalTab;
  filter: BoardFilter;
  counts: {
    all: number;
    attention: number;
    healthy: number;
  };
  summary: {
    sourceCount: number;
    activeCount: number;
    pausedCount: number;
    attentionCount: number;
    attentionNames: string[];
    /** Percent of reads that held, on active rows in this tab. */
    successText: string;
    okCount: number;
    checkCount: number;
    newestCheck: TimedLabel | null;
    nextText: string;
  };
  entries: SignalListEntry[];
};

export function parseSignalTab(raw: string | undefined): SignalTab {
  return raw === "witnesses" ? "witnesses" : "lists";
}

/** Job URLs for the open tab. The list page loads only these. */
export function signalTabUrls(tab: SignalTab): readonly string[] {
  return tab === "witnesses" ? SIGNAL_JOB_URLS.slice(0, 2) : SIGNAL_JOB_URLS.slice(2);
}

export function signalTabForSource(type: string, url: string): SignalTab | null {
  if (type === "witness") {
    return "witnesses";
  }
  if (type === "platform_api" && isOfficialModelListUrl(url)) {
    return "lists";
  }
  return null;
}

export function filterSignalHealthRows(rows: readonly SourceHealthRow[], tab: SignalTab): SourceHealthRow[] {
  return rows.filter((row) => signalTabForSource(row.type, row.url) === tab);
}

export function isSignalHealthRow(row: SourceHealthRow): boolean {
  return sourceUsesWitnessReads(row.type, row.url);
}

export function toSignalsBoardView(
  rows: readonly SourceHealthRow[],
  jobs: readonly SignalJobRow[],
  tab: SignalTab,
  filter: BoardFilter,
  now: Date,
): SignalsBoardView {
  const signalRows = rows.filter(isSignalHealthRow);
  const tabRows = filterSignalHealthRows(signalRows, tab);
  const base = toSourceBoardView(tabRows, [], filter, now);
  const jobsByUrl = new Map(jobs.map((job) => [job.url, job]));
  const held = readsHeldInWindow(tabRows);

  return {
    tab,
    filter: base.filter,
    counts: base.counts,
    summary: {
      sourceCount: base.summary.sourceCount,
      activeCount: base.summary.activeCount,
      pausedCount: base.summary.pausedCount,
      attentionCount: base.summary.attentionCount,
      attentionNames: base.summary.attentionNames,
      successText: held.total === 0 ? "—" : `${Math.round((held.ok / held.total) * 100)}%`,
      okCount: held.ok,
      checkCount: held.total,
      newestCheck: base.summary.newestCheck,
      nextText: base.summary.nextText,
    },
    entries: base.entries.map((entry) => ({
      ...entry,
      href: `/review/signals/${entry.id}`,
      title: witnessCopyForUrl(entry.url).title,
      countsLine: formatSignalCounts(jobsByUrl.get(entry.url), tab),
    })),
  };
}

export type SignalDetailStats = {
  checkCount: number;
  firstCheck: TimedLabel | null;
  holdsText: string;
  disagreements: number | null;
  untrackedModels: number;
  retirements: number | null;
  missing: number | null;
  latestRead: string | null;
};

export type SignalDetailShell = {
  id: number;
  url: string;
  host: string;
  path: string;
  tab: SignalTab;
  typeLabel: "Witness" | "Model list";
  status: SourceDetailView["status"];
  statusLabel: string;
  reason: string;
  tone: SourceDetailView["tone"];
  attention: SourceDetailView["attention"];
  stats: SignalDetailStats;
  strip: SourceDetailView["strip"];
  stripLabel: string;
  stripStart: TimedLabel | null;
  stripEnd: TimedLabel | null;
};

type SourceDetailView = ReturnType<typeof toSourceDetailView>;

/**
 * Header, stats, and strip for a signal source. Findings and read
 * history are separate.
 */
export function toSignalDetailShell(
  source: SourceSummary,
  stats: SourceHealthStats,
  recent: readonly SourceCheckRow[],
  now: Date,
  counts: {
    disagreements: number;
    untrackedModels: number;
    retirements: number;
    missing: number;
    latestRead: Date | null;
  },
): SignalDetailShell {
  const observations: SourceObservationRef[] = [];
  const detail = toSourceDetailView(source, stats, recent, recent, observations, now);
  const tab = signalTabForSource(source.type, source.url);
  if (tab === null) {
    throw new Error("source is not a signal job");
  }
  const typeLabel = tab === "witnesses" ? "Witness" : "Model list";
  return {
    id: detail.id,
    url: detail.url,
    host: detail.host,
    path: detail.path,
    tab,
    typeLabel,
    status: detail.status,
    statusLabel: detail.statusLabel,
    reason: detail.reason,
    tone: detail.tone,
    attention: detail.attention,
    stats: {
      checkCount: stats.checkCount,
      firstCheck: detail.stats.firstCheck,
      holdsText: detail.stats.successText,
      disagreements: tab === "witnesses" ? counts.disagreements : null,
      untrackedModels: counts.untrackedModels,
      retirements: tab === "lists" ? counts.retirements : null,
      missing: tab === "witnesses" ? counts.missing : null,
      latestRead:
        counts.latestRead === null ? null : `${formatUtcCompact(counts.latestRead).short} UTC`,
    },
    strip: detail.strip,
    stripLabel: detail.stripLabel,
    stripStart: detail.stripStart,
    stripEnd: detail.stripEnd,
  };
}

function readsHeldInWindow(rows: readonly SourceHealthRow[]): { ok: number; total: number } {
  let ok = 0;
  let total = 0;
  for (const row of rows) {
    if (!row.active) {
      continue;
    }
    for (const check of row.checks) {
      total += 1;
      if (check.outcome === "ok" || check.outcome === "witness_ok") {
        ok += 1;
      }
    }
  }
  return { ok, total };
}

function formatSignalCounts(job: SignalJobRow | undefined, tab: SignalTab): string | null {
  if (job === undefined || !job.hasSuccessfulRead) {
    return null;
  }
  if (
    job.disagreementCount === null ||
    job.newNameCount === null ||
    job.retirementCount === null ||
    job.missingCount === null
  ) {
    throw new Error("signal counts do not match the last good read");
  }
  if (tab === "lists") {
    return `${tally(job.newNameCount, "untracked model", "untracked models")} · ${tally(job.retirementCount, "retirement", "retirements")}`;
  }
  return `${tally(job.disagreementCount, "disagreement", "disagreements")} · ${tally(job.newNameCount, "untracked model", "untracked models")} · ${tally(job.missingCount, "missing model", "missing models")}`;
}