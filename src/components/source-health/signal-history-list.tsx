import { ChevronRight } from "lucide-react";
import type { SignalHistoryRowView } from "@/app/review/signals-view";
import { HistoryShowMore } from "@/components/source-health/history-show-more";
import { textToneClass } from "@/components/source-health/tones";

const HISTORY_COLUMNS =
  "md:grid md:grid-cols-[minmax(0,1.2fr)_minmax(0,1.4fr)_minmax(0,1fr)_1.25rem] md:items-start md:gap-4";

/** Witness read history. Repeated results group like a pricing page visit list. */
export function SignalHistoryList({ rows }: { rows: readonly SignalHistoryRowView[] }) {
  return (
    <section className="mt-6">
      <div className="flex flex-wrap items-baseline justify-between gap-3">
        <h2 className="text-sm font-medium text-foreground">History</h2>
        <p className="text-sm text-muted-foreground">
          Repeated results are grouped. Open a group to see each read.
        </p>
      </div>
      <div className="mt-3 overflow-hidden rounded-xl border border-border bg-card">
        <div
          className={`hidden border-b border-border px-3 py-2 text-sm text-muted-foreground ${HISTORY_COLUMNS}`}
        >
          <span>Time</span>
          <span>Result</span>
          <span>Counts</span>
          <span className="sr-only">Open</span>
        </div>
        {rows.map((row) =>
          row.kind === "group" ? (
            <HistoryGroup key={row.id} row={row} />
          ) : (
            <HistorySingle key={row.id} row={row} />
          ),
        )}
      </div>
    </section>
  );
}

function HistorySingle({ row }: { row: Extract<SignalHistoryRowView, { kind: "single" }> }) {
  return (
    <div className={`border-b border-border px-3 py-2 last:border-b-0 ${HISTORY_COLUMNS}`}>
      <span className="text-sm text-muted-foreground tabular-nums">{row.time}</span>
      <ResultCell
        status={row.status}
        note={row.note}
        tone={row.tone}
        firstRead={row.firstRead}
      />
      <CountsCell counts={row.counts} />
      <span />
    </div>
  );
}

function HistoryGroup({ row }: { row: Extract<SignalHistoryRowView, { kind: "group" }> }) {
  return (
    <details className="group border-b border-border last:border-b-0 [&>summary::-webkit-details-marker]:hidden">
      <summary className={`cursor-pointer list-none px-3 py-2 ${HISTORY_COLUMNS}`}>
        <RangeLabel from={row.from} to={row.to} />
        <ResultCell
          status={row.status}
          note={row.note}
          tone={row.tone}
          count={row.count}
          firstRead={row.firstRead}
        />
        <CountsCell counts={row.counts} />
        <ChevronRight
          className="mt-0.5 size-4 shrink-0 text-muted-foreground transition-transform group-open:rotate-90"
          aria-hidden="true"
        />
      </summary>
      <ol>
        {row.shown.map((check) => (
          <GroupRead key={check.id} check={check} />
        ))}
      </ol>
      {row.hidden.length === 0 ? null : (
        <HistoryShowMore label={row.showMoreLabel}>
          <ol>
            {row.hidden.map((check) => (
              <GroupRead key={check.id} check={check} />
            ))}
          </ol>
        </HistoryShowMore>
      )}
    </details>
  );
}

function ResultCell({
  status,
  note,
  tone,
  count,
  firstRead = false,
}: {
  status: string;
  note: string | null;
  tone: "unchanged" | "warn" | "error";
  count?: number;
  firstRead?: boolean;
}) {
  const toneClass =
    tone === "unchanged" ? textToneClass("unchanged") : tone === "warn" ? textToneClass("warn") : textToneClass("error");
  return (
    <span>
      <span className="mb-1 block text-muted-foreground md:hidden">Result</span>
      <span className="flex flex-wrap items-center gap-2">
        <span className={toneClass}>{status}</span>
        {count === undefined ? null : (
          <span className="rounded-md border border-border px-1.5 font-mono text-muted-foreground">×{count}</span>
        )}
        {firstRead ? (
          <span className="rounded-md border border-status-info px-1.5 text-status-info">first read</span>
        ) : null}
      </span>
      {note === null ? null : <p className="mt-1 break-all text-sm text-muted-foreground">{note}</p>}
    </span>
  );
}

function CountsCell({ counts }: { counts: string | null }) {
  return (
    <span className="text-sm tabular-nums text-muted-foreground">
      <span className="mb-1 block md:hidden">Counts</span>
      {counts ?? "—"}
    </span>
  );
}

function RangeLabel({
  from,
  to,
}: {
  from: { short: string; dateTime: string };
  to: { short: string; relative: string; dateTime: string };
}) {
  return (
    <span>
      <span className="mb-1 block text-muted-foreground md:hidden">Time</span>
      <span className="block text-foreground tabular-nums text-sm">
        <time dateTime={from.dateTime}>{from.short}</time>
        <span aria-hidden="true"> → </span>
        <time dateTime={to.dateTime}>{to.short}</time>
      </span>
      <span className="block text-sm text-muted-foreground">{to.relative}</span>
    </span>
  );
}

function GroupRead({ check }: { check: { id: number; time: string } }) {
  return (
    <li className="border-t border-border px-3 py-1.5 text-sm text-muted-foreground tabular-nums">
      {check.time}
    </li>
  );
}