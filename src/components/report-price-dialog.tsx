"use client";

import {
  useActionState,
  useEffect,
  useRef,
  useState,
  type FormEvent,
  type KeyboardEvent,
  type ReactNode,
} from "react";
import Link from "next/link";
import { Flag } from "lucide-react";
import { toast } from "sonner";
import {
  CLAIM_DETAILS_MAX,
  claimNoteFromFields,
  PriceReportRefusal,
  priceReportFileField,
  priceReportFileMessage,
  type PriceClaimInput,
  type PriceReportFileField,
} from "@/core/reports/price-report";
import { buttonVariants } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { cn } from "@/lib/utils";

export type FilePriceReportState =
  | { ok: true }
  | { ok: false; message: string; field: PriceReportFileField | null }
  | null;

type ReportProblem = { field: PriceReportFileField | null; message: string };

/**
 * The quiet control on the model page's price-link row.
 * A guest gets a sign-in line. A pending claim gets a sentence.
 * Otherwise the flag button opens the dialog. Filing does not publish a price.
 */
export function ReportPriceDialog({
  signedIn,
  pending,
  labSlug,
  modelSlug,
  priceVersionId,
  action,
  modelName,
  sinceDay,
  dateLine,
  choices,
  className,
}: {
  signedIn: boolean;
  pending: boolean;
  labSlug: string;
  modelSlug: string;
  priceVersionId: number | null;
  action: (previous: FilePriceReportState, formData: FormData) => Promise<FilePriceReportState>;
  modelName: string;
  sinceDay: string | null;
  dateLine: string;
  choices: readonly string[];
  className?: string;
}) {
  if (priceVersionId === null) {
    return null;
  }
  if (!signedIn) {
    return (
      <p className={cn("text-sm leading-6 text-muted-foreground", className)}>
        <Link href="/sign-in" className="text-primary">
          Sign in
        </Link>{" "}
        to report a wrong price.
      </p>
    );
  }
  if (pending) {
    return (
      <p className={cn("text-sm leading-6 text-muted-foreground", className)}>
        A Price report is already waiting for this price.
      </p>
    );
  }
  return (
    <SignedInReport
      labSlug={labSlug}
      modelSlug={modelSlug}
      priceVersionId={priceVersionId}
      action={action}
      modelName={modelName}
      sinceDay={sinceDay}
      dateLine={dateLine}
      choices={choices}
      className={className}
    />
  );
}

function SignedInReport({
  labSlug,
  modelSlug,
  priceVersionId,
  action,
  modelName,
  sinceDay,
  dateLine,
  choices,
  className,
}: {
  labSlug: string;
  modelSlug: string;
  priceVersionId: number;
  action: (previous: FilePriceReportState, formData: FormData) => Promise<FilePriceReportState>;
  modelName: string;
  sinceDay: string | null;
  dateLine: string;
  choices: readonly string[];
  className?: string;
}) {
  const [open, setOpen] = useState(false);
  const [selected, setSelected] = useState<string[]>([]);
  const [sourceUrl, setSourceUrl] = useState("");
  const [details, setDetails] = useState("");
  const [clientProblem, setClientProblem] = useState<ReportProblem | null>(null);
  const [hideServer, setHideServer] = useState(false);
  const [state, formAction, pending] = useActionState(action, null);
  const triggerRef = useRef<HTMLButtonElement>(null);
  const toasted = useRef<FilePriceReportState>(null);
  const claim: PriceClaimInput = {
    components: selected,
    sourceUrl,
    details,
  };
  const serverProblem: ReportProblem | null =
    !hideServer && state?.ok === false ? { field: state.field, message: state.message } : null;
  const problem = clientProblem ?? serverProblem;
  const hasClaim = selected.length > 0 || details.trim().length > 0;

  useEffect(() => {
    if (state === null || state === toasted.current || !state.ok) {
      return;
    }
    toasted.current = state;
    toast("Thanks — your report was sent to our review queue.");
    setSelected([]);
    setSourceUrl("");
    setDetails("");
    setClientProblem(null);
    setHideServer(false);
    setOpen(false);
    triggerRef.current?.focus();
  }, [state]);

  function close() {
    setOpen(false);
    triggerRef.current?.focus();
  }

  function edit() {
    setClientProblem(null);
    setHideServer(true);
  }

  function toggle(label: string) {
    setSelected((current) => {
      const next = new Set(current);
      if (next.has(label)) {
        next.delete(label);
      } else {
        next.add(label);
      }
      return choices.filter((choice) => next.has(choice));
    });
    edit();
  }

  function onSubmit(event: FormEvent<HTMLFormElement>) {
    const next = readClaimProblem(claim);
    if (next !== null) {
      event.preventDefault();
      setClientProblem(next);
      return;
    }
    setClientProblem(null);
    setHideServer(false);
  }

  return (
    <>
      <button
        ref={triggerRef}
        type="button"
        className={cn(
          buttonVariants({ variant: "ghost", size: "sm" }),
          "text-muted-foreground hover:text-primary",
          className,
        )}
        aria-haspopup="dialog"
        aria-expanded={open}
        onClick={() => setOpen(true)}
      >
        <Flag aria-hidden="true" />
        Report a wrong price
      </button>
      {open ? (
        <ReportPricePanel
          labSlug={labSlug}
          modelSlug={modelSlug}
          priceVersionId={priceVersionId}
          versionLine={priceReportVersionLine(modelName, sinceDay, dateLine)}
          choices={choices}
          selected={selected}
          sourceUrl={sourceUrl}
          details={details}
          problem={problem}
          pending={pending}
          canSubmit={hasClaim && !pending}
          formAction={formAction}
          onToggle={toggle}
          onSourceUrl={(value) => {
            setSourceUrl(value);
            edit();
          }}
          onDetails={(value) => {
            setDetails(value);
            edit();
          }}
          onSubmit={onSubmit}
          onClose={close}
        />
      ) : null}
    </>
  );
}

function ReportPricePanel({
  labSlug,
  modelSlug,
  priceVersionId,
  versionLine,
  choices,
  selected,
  sourceUrl,
  details,
  problem,
  pending,
  canSubmit,
  formAction,
  onToggle,
  onSourceUrl,
  onDetails,
  onSubmit,
  onClose,
}: {
  labSlug: string;
  modelSlug: string;
  priceVersionId: number;
  versionLine: string;
  choices: readonly string[];
  selected: readonly string[];
  sourceUrl: string;
  details: string;
  problem: ReportProblem | null;
  pending: boolean;
  canSubmit: boolean;
  formAction: (formData: FormData) => void;
  onToggle: (label: string) => void;
  onSourceUrl: (value: string) => void;
  onDetails: (value: string) => void;
  onSubmit: (event: FormEvent<HTMLFormElement>) => void;
  onClose: () => void;
}) {
  const panelRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    panelRef.current?.focus();
  }, []);

  useEffect(() => {
    const previous = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.body.style.overflow = previous;
    };
  }, []);

  useEffect(() => {
    function onKey(event: globalThis.KeyboardEvent) {
      if (event.key === "Escape") {
        event.preventDefault();
        onClose();
      }
    }
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [onClose]);

  function onKeyDown(event: KeyboardEvent<HTMLDivElement>) {
    if (event.key !== "Tab") {
      return;
    }
    const focusable = focusableElements(event.currentTarget);
    const first = focusable[0];
    const last = focusable[focusable.length - 1];
    if (first === undefined || last === undefined) {
      return;
    }
    const active = document.activeElement;
    if (active === event.currentTarget) {
      event.preventDefault();
      (event.shiftKey ? last : first).focus();
      return;
    }
    if (event.shiftKey && active === first) {
      event.preventDefault();
      last.focus();
    } else if (!event.shiftKey && active === last) {
      event.preventDefault();
      first.focus();
    }
  }

  const componentsError = problem?.field === "components" ? problem.message : null;
  const sourceError = problem?.field === "sourceUrl" ? problem.message : null;
  const detailsError = problem?.field === "details" ? problem.message : null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 px-4 py-6 backdrop-blur-sm"
      onMouseDown={onClose}
    >
      <div
        ref={panelRef}
        role="dialog"
        aria-modal="true"
        aria-labelledby="report-price-title"
        aria-describedby="report-price-subtitle"
        tabIndex={-1}
        className="max-h-[calc(100vh-3rem)] w-full max-w-[520px] overflow-y-auto border border-border bg-card p-5 outline-none sm:p-6"
        onMouseDown={(event) => event.stopPropagation()}
        onKeyDown={onKeyDown}
      >
        <h2 id="report-price-title" className="text-xl font-semibold text-foreground">
          Report a wrong price
        </h2>
        <p id="report-price-subtitle" className="mt-1 text-sm text-muted-foreground">
          {versionLine}
        </p>
        <form noValidate action={formAction} className="mt-5 space-y-4" onSubmit={onSubmit}>
          <input type="hidden" name="labSlug" value={labSlug} />
          <input type="hidden" name="modelSlug" value={modelSlug} />
          <input type="hidden" name="priceVersionId" value={String(priceVersionId)} />
          {selected.map((label) => (
            <input key={label} type="hidden" name="components" value={label} />
          ))}
          <fieldset
            className="space-y-2"
            aria-describedby={componentsError === null ? undefined : "report-price-components-error"}
          >
            <legend id="report-price-which" className="text-sm text-foreground">
              Which price is wrong?
            </legend>
            <div className="flex flex-wrap gap-2">
              {choices.map((label) => {
                const pressed = selected.includes(label);
                return (
                  <button
                    key={label}
                    type="button"
                    aria-pressed={pressed}
                    onClick={() => onToggle(label)}
                    className={
                      pressed
                        ? "border-2 border-primary bg-card px-2.5 py-1 font-mono text-[0.78rem] text-primary"
                        : "border-2 border-border bg-card px-2.5 py-1 font-mono text-[0.78rem] text-muted-foreground hover:text-foreground"
                    }
                  >
                    {label}
                  </button>
                );
              })}
            </div>
            <FieldError id="report-price-components-error" message={componentsError} />
          </fieldset>
          <Field label="Source link" htmlFor="report-price-source">
            <Input
              id="report-price-source"
              name="sourceUrl"
              type="url"
              placeholder="Link to the official pricing page or announcement"
              value={sourceUrl}
              aria-invalid={sourceError !== null}
              aria-describedby={sourceError === null ? undefined : "report-price-source-error"}
              onChange={(event) => onSourceUrl(event.target.value)}
            />
            <FieldError id="report-price-source-error" message={sourceError} />
          </Field>
          <Field label="Details" htmlFor="report-price-details">
            <textarea
              id="report-price-details"
              name="details"
              rows={3}
              maxLength={CLAIM_DETAILS_MAX}
              value={details}
              aria-invalid={detailsError !== null}
              aria-describedby={
                detailsError === null
                  ? "report-price-details-count"
                  : "report-price-details-error report-price-details-count"
              }
              onChange={(event) => onDetails(event.target.value)}
              className="w-full border-2 border-input bg-card px-2.5 py-2 font-mono text-sm text-foreground shadow-[var(--shadow-sm)] outline-none focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50"
            />
            <div className="flex items-start justify-between gap-3">
              <FieldError id="report-price-details-error" message={detailsError} />
              <p
                id="report-price-details-count"
                className="ml-auto font-mono text-xs text-muted-foreground tabular-nums"
              >
                {details.length}/{CLAIM_DETAILS_MAX}
              </p>
            </div>
          </Field>
          <div className="flex flex-wrap items-center justify-end gap-2 pt-2">
            {problem?.field === null ? (
              <p id="report-price-form-error" role="alert" className="mr-auto text-sm text-destructive">
                {problem.message}{" "}
                <button
                  type="submit"
                  disabled={pending}
                  className="font-mono text-sm text-foreground underline underline-offset-2 disabled:opacity-50"
                >
                  Try again
                </button>
              </p>
            ) : null}
            <button
              type="button"
              className={buttonVariants({ variant: "outline", size: "sm" })}
              onClick={onClose}
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={!canSubmit}
              aria-busy={pending}
              className={buttonVariants({ size: "sm" })}
            >
              {pending ? "Sending…" : "Submit report"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

function Field({
  label,
  htmlFor,
  children,
}: {
  label: string;
  htmlFor: string;
  children: ReactNode;
}) {
  return (
    <div className="space-y-2">
      <label htmlFor={htmlFor} className="block text-sm text-foreground">
        {label}
      </label>
      {children}
    </div>
  );
}

function FieldError({ id, message }: { id: string; message: string | null }) {
  if (message === null) {
    return null;
  }
  return (
    <p id={id} className="text-sm text-destructive">
      {message}
    </p>
  );
}

function priceReportVersionLine(modelName: string, sinceDay: string | null, dateLine: string): string {
  const named = sinceDay?.trim() ?? "";
  const day = named.length > 0 ? named : dayFromDateLine(dateLine);
  return `${modelName} · version since ${day}`;
}

function dayFromDateLine(dateLine: string): string {
  const match = /(\d{4}-\d{2}-\d{2})/.exec(dateLine);
  const day = match?.[1];
  if (day !== undefined) {
    return day;
  }
  const trimmed = dateLine.trim().replace(/\.$/, "");
  return trimmed.length > 0 ? trimmed : "the open price";
}

function readClaimProblem(input: PriceClaimInput): ReportProblem | null {
  try {
    claimNoteFromFields(input);
    return null;
  } catch (error) {
    if (error instanceof PriceReportRefusal) {
      return {
        field: priceReportFileField(error.message),
        message: priceReportFileMessage(error.message),
      };
    }
    throw error;
  }
}

function focusableElements(root: HTMLElement): HTMLElement[] {
  return [...root.querySelectorAll<HTMLElement>("button, input, textarea, select, a[href]")].filter(
    (element) => {
      if (element.hasAttribute("disabled") || element.tabIndex === -1) {
        return false;
      }
      return !(element instanceof HTMLInputElement && element.type === "hidden");
    },
  );
}
