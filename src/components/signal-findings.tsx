import Link from "next/link";

/**
 * Short observability notes on a signal job page. Decisions live on /review.
 */
export function SignalLogNotes({
  disagreements,
  untrackedModels,
  retirements,
  isWitness,
}: {
  disagreements: number;
  untrackedModels: number;
  retirements: number;
  isWitness: boolean;
}) {
  const waiting = untrackedModels + retirements;
  const showDisagreementNote = isWitness && disagreements > 0;

  if (!showDisagreementNote && waiting === 0) {
    return null;
  }

  return (
    <div className="mt-6 space-y-3 text-sm leading-6 text-muted-foreground">
      {showDisagreementNote ? (
        <p>
          This read found {disagreements === 1 ? "one price" : `${disagreements} prices`} that differ from the
          open price on this site. An official pricing check was already asked. If the lab page changed, the
          decision is on{" "}
          <Link href="/review" className="text-foreground underline">
            Review
          </Link>
          .
        </p>
      ) : null}
      {waiting > 0 ? (
        <p>
          {waiting === 1 ? "One Review item" : `${waiting} Review items`} from this job{" "}
          {waiting === 1 ? "is" : "are"} waiting on{" "}
          <Link href="/review" className="text-foreground underline">
            Review
          </Link>
          .
        </p>
      ) : null}
    </div>
  );
}