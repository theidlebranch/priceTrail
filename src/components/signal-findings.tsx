import type { ReactNode } from "react";
import type { SignalsView } from "@/app/review/signals-view";
import {
  SignalCandidateForm,
  type DecideCandidateState,
} from "@/components/signal-candidate-form";

/** Open findings only. No page title or count sentence. */
export function SignalFindings({
  view,
  action,
}: {
  view: SignalsView;
  action: (
    previous: DecideCandidateState,
    formData: FormData,
  ) => Promise<DecideCandidateState>;
}) {
  if (view.unread !== null) {
    return null;
  }
  return (
    <div className="mt-10 space-y-8">
      <FindingList title="Disagreements">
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
      <FindingList title="Untracked models">
        {view.candidates.map((row) => (
          <li key={row.id} className="border-b border-border px-4 py-4 last:border-b-0">
            <p className="font-mono text-sm">{row.label}</p>
            <p className="mt-1 text-sm text-muted-foreground">{row.time}</p>
            <SignalCandidateForm candidateId={row.id} action={action} decision="approve" />
          </li>
        ))}
      </FindingList>
      {view.listsRetirement ? (
        <FindingList title="Retirements">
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
      <FindingList title="Missing">
        {view.missing.map((row) => (
          <li key={row.key} className="border-b border-border px-4 py-4 text-sm last:border-b-0">
            <p>{row.model}</p>
            <p className="mt-1 text-muted-foreground">{row.time}</p>
          </li>
        ))}
      </FindingList>
      <FindingList title="Not linked">
        {view.notLinked.map((row) => (
          <li key={row.key} className="border-b border-border px-4 py-4 last:border-b-0">
            <p className="text-sm font-medium">{row.model}</p>
            <p className="mt-1 text-sm text-muted-foreground">{row.sentence}</p>
            <p className="mt-1 text-sm text-muted-foreground">{row.time}</p>
          </li>
        ))}
      </FindingList>
    </div>
  );
}

function FindingList({ title, children }: { title: string; children: ReactNode }) {
  const items = Array.isArray(children) ? children : [children];
  const present = items.some((item) => item !== null && item !== undefined && item !== false);
  if (!present) {
    return null;
  }
  return (
    <section>
      <h2 className="text-base font-medium">{title}</h2>
      <ul className="mt-3 overflow-hidden border border-border">{children}</ul>
    </section>
  );
}