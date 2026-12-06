"use client";

import { useActionState, useState } from "react";
import type { PriceReportEntry } from "@/app/review/price-report-view";
import { priceReportCountLabel } from "@/app/review/price-report-view";
import { buttonVariants } from "@/components/ui/button";

export type DecidePriceReportState = { ok: false; message: string; note: string } | null;

export function PriceReportsPageHeader({ count }: { count?: number }) {
  return (
    <header>
      <h1 className="text-page-title font-semibold tracking-tight">Price reports</h1>
      <p className="mt-3 max-w-2xl text-sm leading-6 text-muted-foreground">
        Claims that a published price is wrong. Accepting one does not change the price.
      </p>
      {count !== undefined ? (
        <p className="mt-3 text-meta text-tertiary-foreground tabular-nums">
          {priceReportCountLabel(count)}
        </p>
      ) : null}
    </header>
  );
}

type NoteField = { state: DecidePriceReportState; key: number };

/**
 * Pending price reports. Accept and decline need a note.
 * Accepting does not change the published price. A refusal puts the typed note back.
 */
export function PriceReportList({
  entries,
  action,
}: {
  entries: readonly PriceReportEntry[];
  action: (previous: DecidePriceReportState, formData: FormData) => Promise<DecidePriceReportState>;
}) {
  return (
    <div>
      <PriceReportsPageHeader count={entries.length} />
      {entries.length === 0 ? (
        <p className="mt-8 text-sm text-muted-foreground">No Price reports are waiting.</p>
      ) : (
        <ul className="mt-8 overflow-hidden rounded-xl border border-border">
          {entries.map((entry) => (
            <li key={entry.id} className="border-b border-border px-4 py-4 last:border-b-0">
              <p className="font-medium text-foreground">
                {entry.labName} / {entry.modelName}
              </p>
              <p className="mt-1 font-mono text-meta text-foreground">{entry.dateLine}</p>
              <p className="mt-1 text-sm text-muted-foreground">{entry.requestedBy}</p>
              <p className="mt-1 font-mono text-meta text-tertiary-foreground">{entry.requestedAtText}</p>
              <p className="mt-2 text-sm whitespace-pre-wrap text-foreground">{entry.note}</p>
              <DecidePriceReportForm
                reportId={entry.id}
                modelName={entry.modelName}
                action={action}
              />
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}

function DecidePriceReportForm({
  reportId,
  modelName,
  action,
}: {
  reportId: number;
  modelName: string;
  action: (previous: DecidePriceReportState, formData: FormData) => Promise<DecidePriceReportState>;
}) {
  const [state, formAction, pending] = useActionState<DecidePriceReportState, FormData>(action, null);
  const [field, setField] = useState<NoteField>({ state, key: 0 });
  const nextField = nextNoteFieldKey(field, state);
  if (nextField !== field) {
    setField(nextField);
  }
  const note = state?.ok === false ? state.note : "";

  return (
    <form action={formAction} className="mt-3 space-y-2" key={field.key}>
      <input type="hidden" name="reportId" value={String(reportId)} />
      <label className="block space-y-2 text-sm leading-6">
        <span className="sr-only">Note</span>
        <textarea
          name="note"
          required
          rows={2}
          aria-label={`Note for ${modelName}`}
          disabled={pending}
          defaultValue={note}
          className="w-full rounded-lg border border-input bg-transparent px-2.5 py-2 text-sm outline-none focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50"
        />
      </label>
      {state?.ok === false ? (
        <p className="text-sm leading-6 text-destructive">{state.message}</p>
      ) : null}
      <div className="flex flex-wrap gap-2">
        <button
          type="submit"
          name="decision"
          value="accept"
          disabled={pending}
          className={buttonVariants({ size: "sm" })}
        >
          Accept
        </button>
        <button
          type="submit"
          name="decision"
          value="decline"
          disabled={pending}
          className={buttonVariants({ variant: "outline", size: "sm" })}
        >
          Decline
        </button>
      </div>
    </form>
  );
}

function nextNoteFieldKey(previous: NoteField, state: DecidePriceReportState): NoteField {
  if (state === previous.state) {
    return previous;
  }
  if (state?.ok === false) {
    return { state, key: previous.key + 1 };
  }
  return { state, key: previous.key };
}
