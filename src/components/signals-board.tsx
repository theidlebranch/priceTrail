import type { ReactNode } from "react";
import Link from "next/link";
import { ChevronRight } from "lucide-react";
import type { SignalBoardView, SignalsView } from "@/app/review/signals-view";
import {
  SignalCandidateForm,
  type DecideCandidateState,
} from "@/components/signal-candidate-form";

/**
 * The two witness jobs. Findings stay on the detail page.
 * A job that has never been stored is not a link.
 * This file does not open a database.
 */
export function SignalJobBoard({ view }: { view: SignalBoardView }) {
  return (
    <div>
      <header>
        <h1 className="text-page-title font-semibold tracking-tight">Signals</h1>
        <p className="mt-3 max-w-2xl text-sm leading-6 text-muted-foreground">
          LiteLLM and OpenRouter are other sites&apos; price lists. OpenAI, Anthropic, and Google also
          have official model lists. A list can name a model or a retirement. None of these publish a
          price.
        </p>
        <div className="mt-4">
          <Link
            href="/review"
            className="text-sm text-muted-foreground underline-offset-4 hover:text-foreground hover:underline"
          >
            Review queue
          </Link>
        </div>
      </header>
      <ul className="mt-8 overflow-hidden rounded-xl border border-border">
        {view.entries.map((entry) => (
          <li
            key={entry.title}
            className={`border-b border-border last:border-b-0 ${
              entry.failed ? "border-l-2 border-l-status-warning" : ""
            }`}
          >
            {entry.href === null ? (
              <JobBody entry={entry} />
            ) : (
              <Link
                href={entry.href}
                className="flex items-start justify-between gap-4 px-4 py-4 hover:bg-secondary"
              >
                <JobBody entry={entry} linked />
                <ChevronRight className="mt-0.5 size-4 shrink-0 text-tertiary-foreground" aria-hidden="true" />
              </Link>
            )}
          </li>
        ))}
      </ul>
    </div>
  );
}

function JobBody({
  entry,
  linked = false,
}: {
  entry: SignalBoardView["entries"][number];
  linked?: boolean;
}) {
  return (
    <div className={linked ? "min-w-0" : "px-4 py-4"}>
      <p className="font-medium text-foreground">{entry.title}</p>
      <p className="mt-1 text-sm text-muted-foreground">{entry.status}</p>
      {entry.lastRun === null ? null : (
        <p className="mt-1 text-sm text-muted-foreground">{entry.lastRun}</p>
      )}
      {entry.note === null ? null : <p className="mt-1 text-sm text-foreground">{entry.note}</p>}
      {entry.fromLastGood === null ? null : (
        <p className="mt-1 text-sm text-muted-foreground">{entry.fromLastGood}</p>
      )}
      {entry.disagreements === null ? null : (
        <p className="mt-2 text-sm tabular-nums text-foreground">
          {entry.disagreements}. {entry.newNames}. {entry.retirements}. {entry.missing}.
        </p>
      )}
    </div>
  );
}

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
