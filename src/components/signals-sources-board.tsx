import type { ReactNode } from "react";
import Link from "next/link";
import type { SignalsBoardView } from "@/app/review/signal-health";
import { CheckStrip } from "@/components/source-health/check-strip";
import { StatusDot } from "@/components/source-health/status-dot";
import { TimeLabel } from "@/components/source-health/time-label";
import { textToneClass } from "@/components/source-health/tones";
import { WitnessStripLegend } from "@/components/source-health/witness-strip-legend";

const FILTERS = [
  { filter: "all", label: "All" },
  { filter: "attention", label: "Needs attention" },
  { filter: "healthy", label: "Healthy" },
] as const;

const SIGNAL_ROW_COLUMNS =
  "lg:grid-cols-[minmax(0,1.2fr)_236px_9.5rem_minmax(0,1.1fr)_1.25rem]";

function tabHref(tab: SignalsBoardView["tab"], filter: string): string {
  const params = new URLSearchParams();
  if (tab === "witnesses") {
    params.set("tab", "witnesses");
  }
  if (filter !== "all") {
    params.set("status", filter);
  }
  const query = params.toString();
  return query === "" ? "/review/signals" : `/review/signals?${query}`;
}

export function SignalsSourcesBoard({
  view,
}: Readonly<{ view: SignalsBoardView }>) {
  return (
    <div>
      <header>
        <h1 className="text-2xl font-semibold tracking-tight">Signals</h1>
        <p className="mt-2 max-w-2xl text-sm leading-snug text-muted-foreground">
          Official model lists name models and retirements. Witnesses are
          third-party price lists. None of these publish a price.
        </p>
      </header>
      <nav className="mt-4 flex flex-wrap gap-2" aria-label="Signal kind">
        <TabLink
          href={tabHref("lists", view.filter)}
          selected={view.tab === "lists"}
        >
          Model lists
        </TabLink>
        <TabLink
          href={tabHref("witnesses", view.filter)}
          selected={view.tab === "witnesses"}
        >
          Witnesses
        </TabLink>
      </nav>
      <SignalSummaryCards summary={view.summary} />
      <div className="mt-4 flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap gap-2">
          {FILTERS.map((chip) => {
            const selected = view.filter === chip.filter;
            const count =
              chip.filter === "all"
                ? view.counts.all
                : chip.filter === "attention"
                  ? view.counts.attention
                  : view.counts.healthy;
            return (
              <Link
                key={chip.filter}
                href={tabHref(view.tab, chip.filter)}
                aria-current={selected ? "page" : undefined}
                className={`rounded-md px-2.5 py-1 text-sm tabular-nums ${
                  selected
                    ? "bg-foreground text-background"
                    : "border border-border text-muted-foreground hover:bg-muted"
                }`}
              >
                {chip.label} {count}
              </Link>
            );
          })}
        </div>
        <WitnessStripLegend />
      </div>
      {view.entries.length === 0 ? (
        <p className="mt-8 text-muted-foreground">
          {view.counts.all === 0
            ? "No sources match this tab yet."
            : "No sources match this filter."}
        </p>
      ) : (
        <div className="mt-4 overflow-hidden rounded-xl border border-border bg-card">
          <div
            className={`hidden border-b border-border px-3 py-2 text-sm text-muted-foreground lg:grid lg:gap-3 ${SIGNAL_ROW_COLUMNS}`}
          >
            <span>Source</span>
            <span>Last 24 reads</span>
            <span>Last read</span>
            <span>Counts</span>
            <span className="sr-only">Open</span>
          </div>
          {view.entries.map((entry) => (
            <SignalRow key={entry.id} entry={entry} />
          ))}
        </div>
      )}
    </div>
  );
}

function TabLink({
  href,
  selected,
  children,
}: Readonly<{
  href: string;
  selected: boolean;
  children: ReactNode;
}>) {
  return (
    <Link
      href={href}
      aria-current={selected ? "page" : undefined}
      className={`rounded-md border px-3 py-1.5 text-sm ${
        selected
          ? "border-foreground bg-foreground text-background"
          : "border-border text-muted-foreground hover:bg-muted"
      }`}
    >
      {children}
    </Link>
  );
}

function SignalRow({
  entry,
}: Readonly<{ entry: SignalsBoardView["entries"][number] }>) {
  return (
    <div
      className={`relative isolate grid gap-2 border-b border-border px-3 py-2 last:border-b-0 hover:bg-muted lg:items-center lg:gap-3 ${SIGNAL_ROW_COLUMNS}`}
    >
      <span className="flex min-w-0 items-start gap-2">
        <span className="mt-1.5">
          <StatusDot tone={entry.tone} />
        </span>
        <span className="min-w-0">
          <Link
            href={entry.href}
            title={entry.url}
            className="block after:absolute after:inset-0 after:z-0"
          >
            <span className="font-medium text-foreground">{entry.title}</span>
            <span className="mt-0.5 block font-mono text-sm text-muted-foreground">
              {entry.path}
            </span>
          </Link>
          <span
            className={`block truncate text-sm ${textToneClass(entry.tone)}`}
            title={entry.reason}
          >
            {entry.reason}
          </span>
        </span>
      </span>
      <span>
        <span className="mb-1 block text-muted-foreground lg:hidden">
          Last 24 reads
        </span>
        <CheckStrip slots={entry.strip} label={entry.stripLabel} />
      </span>
      <span>
        <span className="mb-1 block text-muted-foreground lg:hidden">
          Last read
        </span>
        {entry.lastCheck === null ? (
          <span className="text-muted-foreground">—</span>
        ) : (
          <TimeLabel time={entry.lastCheck} />
        )}
      </span>
      <span className="text-sm tabular-nums text-muted-foreground">
        <span className="mb-1 block lg:hidden">Counts</span>
        {entry.countsLine ?? "—"}
      </span>
      <span className="sr-only">Open {entry.title}</span>
    </div>
  );
}

function SignalSummaryCards({
  summary,
}: Readonly<{
  summary: SignalsBoardView["summary"];
}>) {
  return (
    <div className="mt-4">
      <div className="grid gap-2 md:grid-cols-2 lg:grid-cols-4">
        <article className="rounded-xl border border-border bg-card p-3">
          <h2 className="text-sm text-muted-foreground">Sources</h2>
          <p className="mt-1 text-2xl leading-none font-semibold tracking-tight tabular-nums">
            {summary.sourceCount}
          </p>
          <p className="mt-1 text-sm text-muted-foreground">
            {summary.activeCount} active · {summary.pausedCount} paused
          </p>
        </article>
        <article
          className={`rounded-xl border bg-card p-3 ${
            summary.attentionCount > 0
              ? "border-status-warning"
              : "border-border"
          }`}
        >
          <h2 className="text-sm text-muted-foreground">Needs attention</h2>
          <p className="mt-1 text-2xl leading-none font-semibold tracking-tight tabular-nums">
            {summary.attentionCount}
          </p>
          <p
            className="mt-1 truncate text-sm text-muted-foreground"
            title={summary.attentionNames.join(", ")}
          >
            {summary.attentionNames.length === 0
              ? "None"
              : summary.attentionNames.join(", ")}
          </p>
        </article>
        <article className="rounded-xl border border-border bg-card p-3">
          <h2
            className="text-sm text-muted-foreground"
            title="Newest 24 on each row. A parse that held counts."
          >
            Reads that held
          </h2>
          <p className="mt-1 text-2xl leading-none font-semibold tracking-tight tabular-nums">
            {summary.successText}
          </p>
          <p
            className="mt-1 text-sm text-muted-foreground"
            title="Paused sources are left out."
          >
            {summary.checkCount === 0
              ? "No reads yet"
              : `${summary.okCount} of ${summary.checkCount} reads`}
          </p>
        </article>
        <article className="rounded-xl border border-border bg-card p-3">
          <h2 className="text-sm text-muted-foreground">Latest run</h2>
          {summary.newestCheck === null ? (
            <p className="mt-1 text-sm text-foreground">No read yet</p>
          ) : (
            <>
              <p className="mt-1 text-2xl leading-none font-semibold tracking-tight">
                <TimeLabel time={summary.newestCheck} display="clock" />
              </p>
              <p className="mt-1 text-sm text-muted-foreground">
                {summary.nextText}
              </p>
            </>
          )}
        </article>
      </div>
    </div>
  );
}
