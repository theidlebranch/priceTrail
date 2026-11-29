/**
 * The models page heading. The loading fallback and the loaded list both
 * use it, so the title and description cannot drift apart. The count is
 * the number of rows already loaded. It is omitted while that number is
 * still unknown.
 */
export function ModelsPageHeader({ count }: { count?: number }) {
  return (
    <header className="flex items-start justify-between gap-4">
      <div className="min-w-0">
        <p className="mb-3 flex items-center gap-2.5 font-mono text-[0.72rem] tracking-[0.16em] text-muted-foreground uppercase">
          <span className="inline-block h-2 w-[22px] border-2 border-border bg-primary" aria-hidden="true" />
          public record · no sign-in
        </p>
        <h1 className="text-page-title font-semibold tracking-tight">Tracked models</h1>
        <p className="mt-3 max-w-2xl text-[1.08rem] leading-6 text-muted-foreground">
          Every Model PriceTrail tracks, with its Lab.
        </p>
      </div>
      {count !== undefined ? (
        <p className="shrink-0 font-mono text-meta whitespace-nowrap text-tertiary-foreground tabular-nums">
          {modelCountLabel(count)}
        </p>
      ) : null}
    </header>
  );
}

function modelCountLabel(count: number): string {
  return count === 1 ? "1 model" : `${count} models`;
}
