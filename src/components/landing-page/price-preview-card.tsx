import Link from "next/link";
import type { LandingPriceView } from "@/app/landing/landing-price-view";
import { Card } from "@/components/ui/card";

export function PricePreviewCard({ view }: { view: LandingPriceView }) {
  if (view.kind === "empty") {
    return (
      <Card className="gap-0 overflow-hidden rounded-md border-border bg-card py-0 shadow-none">
        <div className="border-b border-border bg-muted px-4 py-3">
          <p className="text-sm font-semibold">Tracked models</p>
        </div>
        <p className="p-4 text-sm text-muted-foreground">{view.emptyText}</p>
      </Card>
    );
  }

  return (
    <Card className="gap-0 overflow-hidden rounded-md border-border bg-card py-0 shadow-none">
      <div className="flex items-center justify-between gap-2 border-b border-border bg-muted px-4 py-3">
        <div className="flex min-w-0 items-center gap-2">
          <span className="size-2.5 shrink-0 rounded-full bg-primary" />
          <Link href={view.modelHref} className="truncate text-sm font-semibold hover:underline">
            {view.labName} · {view.modelName}
          </Link>
        </div>
      </div>

      <div className="space-y-4 p-4">
        {view.tiles.length > 0 ? (
          <div
            className={`grid gap-2 border-b border-border pb-3 text-center ${
              view.tiles.length === 2 ? "grid-cols-2" : "grid-cols-3"
            }`}
          >
            {view.tiles.map((item) => (
              <div
                key={item.label}
                className="rounded-md border border-border bg-muted/70 p-2.5"
              >
                <p className="mb-1 text-[10px] uppercase text-muted-foreground">{item.label}</p>
                <p className={`font-mono text-base font-semibold ${item.tone}`}>{item.price}</p>
                <p className="text-[10px] text-muted-foreground">/ 1M tokens</p>
              </div>
            ))}
          </div>
        ) : null}

        <dl className="space-y-2 text-sm">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <dt className="text-muted-foreground">Price changed:</dt>
            <dd className="font-mono text-xs font-medium">{view.priceChangedLine}</dd>
          </div>
          <div className="flex flex-wrap items-center justify-between gap-2">
            <dt className="text-muted-foreground">Last checked:</dt>
            <dd className="inline-flex items-center gap-1.5 font-mono text-xs">
              {view.lastCheckedLine.startsWith("Last checked: ") ? (
                <>
                  <span className="size-1.5 rounded-full bg-status-ok" />
                  {view.lastCheckedLine.slice("Last checked: ".length)}
                </>
              ) : (
                <span>{view.lastCheckedLine}</span>
              )}
            </dd>
          </div>
        </dl>

        <div className="space-y-2 border-t border-border pt-3 font-mono text-xs">
          <div className="flex flex-wrap justify-between gap-2">
            <span className="text-muted-foreground">Source:</span>
            <span className="break-all text-primary">{view.sourceUrl}</span>
          </div>
          <div className="flex flex-wrap justify-between gap-2">
            <span className="text-muted-foreground">Archived copy:</span>
            {view.archiveUrl === null ? (
              <span className="text-muted-foreground">{view.archiveMissingText}</span>
            ) : (
              <span className="break-all text-secondary-foreground">{view.archiveUrl}</span>
            )}
          </div>
        </div>
      </div>

      {view.rawContentHash !== null ? (
        <div className="flex items-center justify-between gap-2 border-t border-border bg-muted px-4 py-2 font-mono text-[10px] text-muted-foreground">
          <span className="truncate">
            SHA-256: {view.rawContentHash.slice(0, 8)}…{view.rawContentHash.slice(-4)}
          </span>
          <Link href={view.modelHref} className="shrink-0 text-primary hover:underline">
            View model
          </Link>
        </div>
      ) : null}
    </Card>
  );
}