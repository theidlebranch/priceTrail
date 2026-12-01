import type { SourceBoardView } from "@/app/review/source-health";
import { TimeLabel } from "@/components/source-health/time-label";

/** Counts already on the view. This does not ask the database again. */
export function SummaryCards({ summary }: { summary: SourceBoardView["summary"] }) {
  return (
    <div className="mt-6">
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
            summary.attentionCount > 0 ? "border-status-warning" : "border-border"
          }`}
        >
          <h2 className="text-sm text-muted-foreground">Needs attention</h2>
          <p className="mt-1 text-2xl leading-none font-semibold tracking-tight tabular-nums">
            {summary.attentionCount}
          </p>
          <p className="mt-1 truncate text-sm text-muted-foreground" title={summary.attentionNames.join(", ")}>
            {summary.attentionNames.length === 0 ? "None" : summary.attentionNames.join(", ")}
          </p>
        </article>
        <article className="rounded-xl border border-border bg-card p-3">
          <h2
            className="text-sm text-muted-foreground"
            title="Newest 24 on each pricing page. A matching snapshot counts."
          >
            Visits that held
          </h2>
          <p className="mt-1 text-2xl leading-none font-semibold tracking-tight tabular-nums">
            {summary.successText}
          </p>
          <p className="mt-1 text-sm text-muted-foreground" title="Paused sources are left out.">
            {summary.checkCount === 0
              ? "No visits yet"
              : `${summary.okCount} of ${summary.checkCount} visits`}
          </p>
          {summary.visitMix === null ? null : (
            <p className="text-sm text-muted-foreground">{summary.visitMix}</p>
          )}
        </article>
        <article className="rounded-xl border border-border bg-card p-3">
          <h2 className="text-sm text-muted-foreground">Latest run</h2>
          {summary.newestCheck === null ? (
            <p className="mt-1 text-sm text-foreground">No check yet</p>
          ) : (
            <>
              <p className="mt-1 text-2xl leading-none font-semibold tracking-tight">
                <TimeLabel time={summary.newestCheck} display="clock" />
              </p>
              <p className="mt-1 text-sm text-muted-foreground">{summary.nextText}</p>
            </>
          )}
        </article>
      </div>
    </div>
  );
}
