import type { ReactNode } from "react";
import type { SignalsView } from "@/app/review/signals-view";
import {
  SignalCandidateForm,
  type DecideCandidateState,
} from "@/components/signal-candidate-form";

/**
 * One Witness's findings. Approve adds the model with no price.
 * Reject leaves it out. The page passes the action, so this file
 * does not open a database.
 *
 * Reading order: which Witness, whether the last read worked, the
 * counts, then the findings. Empty counted lists stay off the page
 * because the count line already says zero.
 */
export function SignalsBoard({
  view,
  action,
  heading = "section",
}: {
  view: SignalsView;
  action: (
    previous: DecideCandidateState,
    formData: FormData,
  ) => Promise<DecideCandidateState>;
  heading?: "page" | "section";
}) {
  const titleClass =
    heading === "page" ? "text-page-title font-semibold tracking-tight" : "text-2xl font-semibold tracking-tight";
  const level = heading === "page" ? "h2" : "h3";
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
      {view.unread !== null ? null : (
        <div className="mt-8 space-y-8">
          <FindingList title="Disagreements" empty={view.emptyDisagreements} level={level} hideEmpty={counts !== null}>
            {view.disagreements.map((row) => (
              <li key={row.key} className="border-b border-border px-4 py-4 last:border-b-0">
                <p className="text-sm font-medium">{row.model}</p>
                <p className="mt-1 text-sm text-muted-foreground">
                  {row.dimension}: ours {row.ours}, witness {row.witness}
                </p>
                <p className="mt-1 text-sm text-muted-foreground">{row.time}</p>
              </li>
            ))}
          </FindingList>
          <FindingList title="Untracked models" empty={view.emptyCandidates} level={level} hideEmpty={counts !== null}>
            {view.candidates.map((row) => (
              <li key={row.id} className="border-b border-border px-4 py-4 last:border-b-0">
                <p className="font-mono text-sm">{row.label}</p>
                <p className="mt-1 text-sm text-muted-foreground">{row.time}</p>
                <SignalCandidateForm candidateId={row.id} action={action} decision="approve" />
              </li>
            ))}
          </FindingList>
          {view.listsRetirement || view.retirements.length > 0 ? (
            <FindingList title="Retirements" empty={view.emptyRetirements} level={level} hideEmpty={counts !== null}>
              {view.retirements.map((row) => (
                <li key={row.id} className="border-b border-border px-4 py-4 last:border-b-0">
                  <p className="font-mono text-sm">{row.label}</p>
                  <p className="mt-1 text-sm text-foreground">{row.hint}</p>
                  <p className="mt-1 text-sm text-muted-foreground">{row.time}</p>
                  <SignalCandidateForm candidateId={row.id} action={action} decision="accept" />
                </li>
              ))}
            </FindingList>
          ) : null}
          <FindingList title="Missing" empty={view.emptyMissing} level={level} hideEmpty={counts !== null}>
            {view.missing.map((row) => (
              <li key={row.key} className="border-b border-border px-4 py-4 text-sm last:border-b-0">
                <p>{row.model}</p>
                <p className="mt-1 text-muted-foreground">{row.time}</p>
              </li>
            ))}
          </FindingList>
          <FindingList title="Not linked" empty={view.emptyNotLinked} level={level} hideEmpty={false}>
            {view.notLinked.map((row) => (
              <li key={row.key} className="border-b border-border px-4 py-4 last:border-b-0">
                <p className="text-sm font-medium">{row.model}</p>
                <p className="mt-1 text-sm text-muted-foreground">{row.sentence}</p>
                <p className="mt-1 text-sm text-muted-foreground">{row.time}</p>
              </li>
            ))}
          </FindingList>
        </div>
      )}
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
  parts.push(tally(view.missing.length, "missing", "missing"));
  return {
    line: `${parts.join(". ")}.`,
    title: `${file.sentence} ${compared.meaning}`,
  };
}

function tally(count: number, one: string, many: string): string {
  return count === 1 ? `1 ${one}` : `${count} ${many}`;
}

function FindingList({
  title,
  empty,
  level,
  hideEmpty,
  children,
}: {
  title: string;
  empty: string | null;
  level: "h2" | "h3";
  hideEmpty: boolean;
  children: ReactNode;
}) {
  const items = Array.isArray(children) ? children : [children];
  const present = items.some((item) => item !== null && item !== undefined && item !== false);
  const Heading = level;
  if (!present) {
    if (hideEmpty || empty === null) {
      return null;
    }
    return (
      <section>
        <Heading className="text-base font-medium">{title}</Heading>
        <p className="mt-3 text-sm text-muted-foreground">{empty}</p>
      </section>
    );
  }
  return (
    <section>
      <Heading className="text-base font-medium">{title}</Heading>
      <ul className="mt-3 overflow-hidden border border-border">{children}</ul>
    </section>
  );
}
