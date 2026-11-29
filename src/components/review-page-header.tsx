import Link from "next/link";

/**
 * The review page heading. The loading fallback and the loaded queue both
 * use it, so the title and the Source health link cannot drift apart.
 * The count is the Price change rows already loaded. It is omitted
 * while that number is still unknown. Other kinds show their counts
 * on the tabs.
 */
export function ReviewPageHeader({ count }: { count?: number }) {
  return (
    <header className="flex flex-wrap items-start justify-between gap-x-4 gap-y-3">
      <div className="min-w-48 flex-1">
        <h1 className="text-page-title font-semibold tracking-tight">Review</h1>
        <p className="mt-3 max-w-2xl text-sm leading-6 text-muted-foreground">
          Waiting Review items. A Price change is not a published price.
        </p>
        {count !== undefined ? (
          <p className="mt-3 text-meta text-tertiary-foreground tabular-nums">{waitingCountLabel(count)}</p>
        ) : null}
      </div>
      <Link
        href="/review/sources"
        className="text-sm text-muted-foreground underline-offset-4 hover:text-foreground hover:underline"
      >
        Source health
      </Link>
    </header>
  );
}

function waitingCountLabel(count: number): string {
  return count === 1 ? "1 waiting" : `${count} waiting`;
}
