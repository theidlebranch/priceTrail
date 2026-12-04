export function ModelsPageHeader({ count }: Readonly<{ count?: number }>) {
  return (
    <header className="flex items-start justify-between gap-4">
      <div className="min-w-0">
        <h1 className="text-page-title font-semibold tracking-tight">
          Tracked models
        </h1>
        <p className="mt-3 max-w-2xl text-[1.08rem] leading-6 text-muted-foreground">
          Every Model PriceTrail tracks, with its Lab.
        </p>
      </div>
      {count !== undefined ? (
        <p className="shrink-0 font-mono text-meta whitespace-nowrap text-tertiary-foreground tabular-nums">
          {count ? `${count} models` : "0 models"}
        </p>
      ) : null}
    </header>
  );
}
