import Link from "next/link";
import type { SignalDetailShell } from "@/app/review/signal-health";
import type { SignalHistoryView, SignalsView } from "@/app/review/signals-view";
import { AttentionPanel } from "@/components/source-health/attention-panel";
import { CheckStrip } from "@/components/source-health/check-strip";
import { SignalHistoryList } from "@/components/source-health/signal-history-list";
import { StatusDot } from "@/components/source-health/status-dot";
import { TimeLabel } from "@/components/source-health/time-label";
import { textToneClass } from "@/components/source-health/tones";
import { WitnessStripLegend } from "@/components/source-health/witness-strip-legend";
import { buttonVariants } from "@/components/ui/button";
import { SignalLogNotes } from "@/components/signal-findings";

function signalsListHref(tab: SignalDetailShell["tab"]): string {
  return tab === "witnesses" ? "/review/signals?tab=witnesses" : "/review/signals";
}

/**
 * One model list or witness. Findings are the last good read. Older
 * reads are grouped in a history table. This file does not open a database.
 */
export function SignalDetail({
  shell,
  findings,
  history,
}: {
  shell: SignalDetailShell;
  findings: SignalsView;
  history: SignalHistoryView;
}) {
  return (
    <div>
      <nav className="text-sm text-muted-foreground">
        <Link href={signalsListHref(shell.tab)} className="underline-offset-4 hover:text-foreground hover:underline">
          Signals
        </Link>
        <span aria-hidden="true"> / </span>
        <span className="text-foreground">{findings.title}</span>
      </nav>
      <div className="mt-2 flex flex-wrap items-start justify-between gap-3">
        <div className="min-w-0">
          <h1 className="text-2xl font-semibold tracking-tight">{findings.title}</h1>
          <p className="mt-1 font-mono break-all text-muted-foreground">{shell.path}</p>
        </div>
        <a
          href={shell.url}
          className={buttonVariants({ variant: "outline", size: "sm" })}
          rel="noreferrer"
          target="_blank"
        >
          Open page
        </a>
      </div>
      <div className="mt-3 flex flex-wrap gap-2">
        <span
          className={`inline-flex items-center gap-1.5 rounded-full border border-border px-2.5 py-1 text-sm ${textToneClass(shell.tone)}`}
        >
          <StatusDot tone={shell.tone} />
          {shell.statusLabel}
        </span>
        <span className="rounded-full border border-border px-2.5 py-1 text-sm text-muted-foreground">
          {shell.typeLabel}
        </span>
      </div>
      <AttentionPanel attention={shell.attention} />
      <DetailStats stats={shell.stats} tab={shell.tab} />
      <SignalLogNotes
        disagreements={shell.stats.disagreements ?? 0}
        untrackedModels={shell.stats.untrackedModels}
        retirements={shell.stats.retirements ?? 0}
        isWitness={shell.tab === "witnesses"}
      />
      <section className="mt-6">
        <h2 className="text-sm font-medium text-foreground">Last 24 reads</h2>
        <div className="mt-3 rounded-xl border border-border bg-card p-3">
          <div className="mb-2 flex flex-wrap justify-between gap-3 text-sm text-muted-foreground">
            {shell.stripStart === null ? (
              <span>No reads yet</span>
            ) : (
              <TimeLabel time={shell.stripStart} display="short" />
            )}
            {shell.stripEnd === null ? null : (
              <span>
                <TimeLabel time={shell.stripEnd} display="short" />
                <span> (latest)</span>
              </span>
            )}
          </div>
          <CheckStrip slots={shell.strip} label={shell.stripLabel} />
          <div className="mt-3">
            <WitnessStripLegend />
          </div>
        </div>
      </section>
      {history.empty !== null ? (
        <p className="mt-6 text-sm text-muted-foreground">{history.empty}</p>
      ) : (
        <SignalHistoryList rows={history.rows} />
      )}
      {history.olderHref === null ? null : (
        <Link href={history.olderHref} className="mt-3 inline-block text-foreground underline">
          Older reads
        </Link>
      )}
    </div>
  );
}

function DetailStats({
  stats,
  tab,
}: {
  stats: SignalDetailShell["stats"];
  tab: SignalDetailShell["tab"];
}) {
  const latest =
    stats.latestRead === null ? "No read yet" : `Latest ${stats.latestRead} · ${stats.holdsText} held`;
  const reviewHint =
    tab === "witnesses" && (stats.disagreements ?? 0) > 0
      ? "May become a Price change on Review"
      : "Decide on Review";
  const cards: { label: string; value: string; hint: string; href: string | null }[] = [
    {
      label: "Checks",
      value: String(stats.checkCount),
      hint:
        stats.firstCheck === null
          ? "No read yet"
          : `First read ${stats.firstCheck.short} UTC · ${latest}`,
      href: null,
    },
    ...(stats.disagreements !== null
      ? [
          {
            label: "Disagreements",
            value: String(stats.disagreements),
            hint: reviewHint,
            href: null,
          },
        ]
      : []),
    {
      label: "Untracked models",
      value: String(stats.untrackedModels),
      hint: stats.untrackedModels > 0 ? reviewHint : "None waiting",
      href: stats.untrackedModels > 0 ? "/review" : null,
    },
    ...(stats.retirements !== null
      ? [
          {
            label: "Retirements",
            value: String(stats.retirements),
            hint: stats.retirements > 0 ? reviewHint : "None waiting",
            href: stats.retirements > 0 ? "/review" : null,
          },
        ]
      : []),
  ].slice(0, 4);

  return (
    <div className="mt-4 grid gap-2 md:grid-cols-2 lg:grid-cols-4">
      {cards.map((card) => (
        <article key={card.label} className="rounded-xl border border-border bg-card p-3">
          <h2 className="text-sm text-muted-foreground">{card.label}</h2>
          {card.href === null ? (
            <p className="mt-1 text-2xl leading-none font-semibold tracking-tight tabular-nums">{card.value}</p>
          ) : (
            <Link
              href={card.href}
              className="mt-1 block text-2xl leading-none font-semibold tracking-tight tabular-nums underline-offset-4 hover:underline"
            >
              {card.value}
            </Link>
          )}
          <p className="mt-1 text-sm text-muted-foreground">{card.hint}</p>
        </article>
      ))}
    </div>
  );
}