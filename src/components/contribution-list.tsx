import type { LabRequestEntry } from "@/app/labs/lab-request-view";
import type { PriceReportEntry } from "@/app/review/price-report-view";
import Link from "next/link";

/**
 * The suggestions one account has made. A guest does not see rows.
 * An empty list is a signed-in account with no suggestions.
 */
export function ContributionList({
  entries,
  priceReports,
  signedIn,
}: {
  entries: readonly LabRequestEntry[];
  priceReports: readonly PriceReportEntry[];
  signedIn: boolean;
}) {
  return (
    <div>
      <header>
        <h1 className="text-page-title font-semibold tracking-tight">Requests</h1>
        <p className="mt-3 max-w-2xl text-sm leading-6 text-muted-foreground">
          Labs you asked PriceTrail to track, and prices you said look wrong.
        </p>
      </header>
      {!signedIn ? (
        <p className="mt-8 text-sm leading-6 text-muted-foreground">
          <Link href="/sign-in" className="text-primary">
            Sign in
          </Link>{" "}
          to see your Requests.
        </p>
      ) : (
        <>
          <LabRequests entries={entries} />
          <PriceReports entries={priceReports} />
        </>
      )}
    </div>
  );
}

function LabRequests({ entries }: { entries: readonly LabRequestEntry[] }) {
  return (
    <section className="mt-8">
      <h2 className="text-base font-medium">Labs</h2>
      {entries.length === 0 ? (
        <p className="mt-3 text-sm text-muted-foreground">You have not made a lab Request.</p>
      ) : (
        <ul className="mt-3 overflow-hidden rounded-xl border border-border">
          {entries.map((entry) => (
            <li key={entry.id} className="border-b border-border px-4 py-4 last:border-b-0">
              <p className="font-medium text-foreground">{entry.labName}</p>
              <p className="mt-1 text-sm text-muted-foreground">{entry.statusLabel}</p>
              <p className="mt-1 font-mono text-meta text-tertiary-foreground">{entry.requestedAtText}</p>
              {entry.reviewNote === null ? null : (
                <p className="mt-2 text-sm text-foreground">{entry.reviewNote}</p>
              )}
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}

function PriceReports({ entries }: { entries: readonly PriceReportEntry[] }) {
  return (
    <section className="mt-10">
      <h2 className="text-base font-medium">Price reports</h2>
      {entries.length === 0 ? (
        <p className="mt-3 text-sm text-muted-foreground">You have not filed a Price report.</p>
      ) : (
        <ul className="mt-3 overflow-hidden rounded-xl border border-border">
          {entries.map((entry) => (
            <li key={entry.id} className="border-b border-border px-4 py-4 last:border-b-0">
              <p className="font-medium text-foreground">
                {entry.labName} / {entry.modelName}
              </p>
              <p className="mt-1 font-mono text-meta text-foreground">{entry.dateLine}</p>
              <p className="mt-1 text-sm text-muted-foreground">{entry.statusLabel}</p>
              <p className="mt-2 text-sm whitespace-pre-wrap text-foreground">{entry.note}</p>
              {entry.reviewNote === null ? null : (
                <p className="mt-2 text-sm text-foreground">{entry.reviewNote}</p>
              )}
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}
