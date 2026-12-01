import type { SignalsView } from "@/app/review/signals-view";

/**
 * Legacy witness findings header for tests. Production signal pages use
 * SignalDetail and SignalLogNotes instead of decision forms here.
 */
export function SignalsBoard({
  view,
  heading = "section",
}: {
  view: SignalsView;
  heading?: "page" | "section";
}) {
  const titleClass =
    heading === "page" ? "text-page-title font-semibold tracking-tight" : "text-2xl font-semibold tracking-tight";
  const latest = view.latest;
  const failed = latest !== null && latest.status !== "Read held";
  const counts = countLine(view);
  return (
    <div>
      <header>
        {heading === "page" ? (
          <h1 className={titleClass}>{view.title}</h1>
        ) : (
          <h2 className={titleClass}>{view.title}</h2>
        )}
        <p className="mt-3 max-w-2xl text-sm leading-6 text-muted-foreground">{view.description}</p>
        {view.unread !== null ? <p className="mt-4 text-sm text-muted-foreground">{view.unread}</p> : null}
        {latest === null ? null : (
          <p className="mt-4 text-sm">
            <span className={failed ? "text-destructive" : "text-foreground"}>{latest.status}</span>
            <span className="text-muted-foreground"> · {latest.time}</span>
          </p>
        )}
        {latest?.note === null || latest === null ? null : (
          <p className="mt-1 text-sm text-muted-foreground">{latest.note}</p>
        )}
        {latest?.fromLastGood === null || latest === null ? null : (
          <p className="mt-1 text-sm text-muted-foreground">{latest.fromLastGood}</p>
        )}
        {counts === null ? null : (
          <p className="mt-3 text-sm tabular-nums text-muted-foreground" title={counts.title}>
            {counts.line}
          </p>
        )}
      </header>
    </div>
  );
}

function countLine(view: SignalsView): { line: string; title: string } | null {
  const file = view.file;
  const compared = view.compared;
  if (file === null || compared === null) {
    return null;
  }
  const parts = [
    tally(file.count, "name", "names"),
    compared.agreed,
    compared.notCompared,
    compared.disagree,
    tally(view.candidates.length, "untracked model", "untracked models"),
  ];
  if (view.listsRetirement) {
    parts.push(tally(view.retirements.length, "Retirement", "Retirements"));
  }
  return {
    line: `${parts.join(". ")}.`,
    title: `${file.sentence} ${compared.meaning}`,
  };
}

function tally(count: number, one: string, many: string): string {
  return count === 1 ? `1 ${one}` : `${count} ${many}`;
}