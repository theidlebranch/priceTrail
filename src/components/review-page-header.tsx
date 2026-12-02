export function ReviewPageHeader({ count }: Readonly<{ count?: number }>) {
  return (
    <header className="flex flex-wrap items-start justify-between gap-x-4 gap-y-3">
      <div className="min-w-48 flex-1">
        <h1 className="text-page-title font-semibold tracking-tight">Review</h1>
        <p className="mt-3 max-w-2xl text-sm leading-6 text-muted-foreground">
          Waiting Review items. A Price change is not a published price.
        </p>
        <p className="mt-3 text-meta text-tertiary-foreground tabular-nums">
          {count ? `${count} waiting` : "0 waiting"}
        </p>
      </div>
    </header>
  );
}
