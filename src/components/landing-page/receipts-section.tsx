import Link from "next/link";
import { History, ShieldCheck } from "lucide-react";
import type { LandingPriceView } from "@/app/landing/landing-price-view";
import { Card } from "@/components/ui/card";
import { SectionHeading } from "@/components/landing-page/section-heading";
import { PriceHistoryChart } from "@/components/price-history-chart";

export function ReceiptsSection({ view }: { view: LandingPriceView }) {
  return (
    <section
      id="receipts"
      className="scroll-mt-16 border-b border-border bg-card py-14"
    >
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-10">
        <SectionHeading
          eyebrow="Evidence"
          title="Every number has a receipt."
          description="Every price links back to the page it came from: source URL, fetch time, an archived copy, and a content hash anyone can check."
        />

        {view.kind === "empty" ? (
          <p className="text-sm text-muted-foreground">{view.emptyText}</p>
        ) : (
          <div className="grid grid-cols-1 items-stretch gap-6 lg:grid-cols-12">
            <Card className="flex flex-col justify-between gap-4 rounded-md border-border bg-muted/50 p-5 shadow-none sm:p-6 lg:col-span-7">
              <div>
                <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <p className="text-xs font-semibold uppercase">
                      <Link href={view.modelHref} className="hover:underline">
                        {view.labName} · {view.modelName}
                      </Link>
                    </p>
                    <p className="mt-0.5 text-xs text-muted-foreground">
                      Input price ($ / 1M tokens)
                    </p>
                  </div>
                </div>
                {view.inputSeries.length > 0 ? (
                  <div className="rounded-md border border-border bg-card p-3 sm:p-4">
                    <PriceHistoryChart series={view.inputSeries} />
                  </div>
                ) : (
                  <p className="text-sm text-muted-foreground">No input price is published.</p>
                )}
              </div>
              <div className="flex items-start gap-2.5 rounded-md border border-border bg-card p-3 text-xs leading-5">
                <History className="mt-0.5 size-4 shrink-0 text-primary" />
                <p>
                  <span className="font-semibold text-primary">Interval, not instant: </span>
                  {view.intervalNote}
                </p>
              </div>
            </Card>

            <Card className="flex flex-col justify-between gap-0 rounded-md border-border bg-card p-5 shadow-none sm:p-6 lg:col-span-5">
              <div>
                <div className="flex items-center justify-between gap-2 border-b border-border pb-3">
                  <div className="flex items-center gap-2">
                    <ShieldCheck className="size-4 text-primary" />
                    <span className="text-sm font-semibold">Evidence for this price</span>
                  </div>
                </div>
                <dl className="space-y-4 pt-4 font-mono text-xs">
                  <div>
                    <dt className="mb-0.5 font-sans text-[10px] uppercase text-muted-foreground">
                      Source URL
                    </dt>
                    <dd className="break-all text-primary">{view.sourceUrl}</dd>
                  </div>
                  <div>
                    <dt className="mb-0.5 font-sans text-[10px] uppercase text-muted-foreground">
                      Fetched at
                    </dt>
                    <dd className="font-medium">
                      {view.fetchedAtText ?? "No fetch time is stored for this price."}
                    </dd>
                  </div>
                  <div>
                    <dt className="mb-0.5 font-sans text-[10px] uppercase text-muted-foreground">
                      Internet Archive copy
                    </dt>
                    <dd className="break-all text-muted-foreground">
                      {view.archiveUrl ?? view.archiveMissingText}
                    </dd>
                  </div>
                  <div>
                    <dt className="mb-0.5 font-sans text-[10px] uppercase text-muted-foreground">
                      Content hash (SHA-256)
                    </dt>
                    <dd className="break-all rounded border border-border bg-muted p-2 text-[11px]">
                      {view.rawContentHash ?? view.hashMissingText}
                    </dd>
                  </div>
                </dl>
              </div>
              <p className="mt-6 border-t border-border pt-4 font-mono text-[11px] leading-5 text-muted-foreground">
                We also keep our own copy of the page, in case the archive capture fails.
              </p>
            </Card>
          </div>
        )}
      </div>
    </section>
  );
}