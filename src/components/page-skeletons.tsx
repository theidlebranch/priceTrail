import Link from "next/link";
import { ModelsPageHeader } from "@/components/models-page-header";
import { LabsPageHeader } from "@/components/labs-page-header";
import { ReviewPageHeader } from "@/components/review-page-header";
import { AccountsPageHeader } from "@/components/account-list";
import { RequestsPageHeader } from "@/components/lab-request-list";
import { PriceReportsPageHeader } from "@/components/price-report-list";
import { Skeleton } from "@/components/ui/skeleton";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { cn } from "@/lib/utils";

const SKELETON_ROWS = 4;

function Bar({
  size = "short",
  className,
}: Readonly<{ size?: "short" | "long"; className?: string }>) {
  return (
    <Skeleton
      className={cn("h-4", size === "short" ? "w-24" : "w-48", className)}
      aria-hidden="true"
    />
  );
}

function SkeletonTable({
  columns,
  className,
  caption,
  srOnlyColumns = [],
}: Readonly<{
  columns: readonly string[];
  className?: string;
  caption?: string;
  srOnlyColumns?: readonly string[];
}>) {
  return (
    <div className={className}>
      <Table>
        {caption === undefined ? null : <caption className="sr-only">{caption}</caption>}
        <TableHeader>
          <TableRow className="hover:bg-transparent">
            {columns.map((column) => (
              <TableHead key={column} scope="col">
                <span className={srOnlyColumns.includes(column) ? "sr-only" : undefined}>{column}</span>
              </TableHead>
            ))}
          </TableRow>
        </TableHeader>
        <TableBody>
          {Array.from({ length: SKELETON_ROWS }, (_, index) => (
            <TableRow key={index}>
              {columns.map((column) => (
                <TableCell key={column}>
                  <Bar size={column === columns[0] ? "long" : "short"} />
                </TableCell>
              ))}
            </TableRow>
          ))}
        </TableBody>
      </Table>
    </div>
  );
}

type SkeletonListProps = Readonly<{
  className?: string;
  rowClassName: string;
  lines?: 1 | 2 | 3;
  bordered?: boolean;
}>;

function SkeletonList({
  className,
  rowClassName,
  lines = 1,
  bordered = true,
}: SkeletonListProps) {
  return (
    <ul className={cn("overflow-hidden", bordered && "border border-border", className)}>
      {Array.from({ length: SKELETON_ROWS }, (_, index) => (
        <li key={index} className={cn("border-b border-border last:border-b-0", rowClassName)}>
          <Bar size="long" />
          {lines >= 2 ? <Bar size="short" className="mt-1" /> : null}
          {lines >= 3 ? <Bar size="short" className="mt-1" /> : null}
        </li>
      ))}
    </ul>
  );
}

const BOARD_SUMMARY_CARDS = [
  "Sources",
  "Needs attention",
  "Visits that held",
  "Latest run",
] as const;

function SummaryCardSkeleton({ title }: Readonly<{ title: string }>) {
  return (
    <article className="rounded-xl border border-border bg-card p-3">
      <h2 className="text-sm text-muted-foreground">{title}</h2>
      <Skeleton className="mt-1 h-8 w-16" aria-hidden="true" />
      <Skeleton className="mt-1 h-4 w-32" aria-hidden="true" />
    </article>
  );
}

function StatCardsGrid({ titles }: Readonly<{ titles: readonly string[] }>) {
  return (
    <div className="grid gap-2 md:grid-cols-2 lg:grid-cols-4">
      {titles.map((cardTitle) => (
        <SummaryCardSkeleton key={cardTitle} title={cardTitle} />
      ))}
    </div>
  );
}

function StripPanelSkeleton({
  label,
}: Readonly<{ label: "Last 24 checks" | "Last 24 reads" }>) {
  return (
    <section className="mt-6">
      <h2 className="text-sm font-medium text-foreground">{label}</h2>
      <div className="mt-3 rounded-xl border border-border bg-card p-3">
        <Skeleton className="h-4 w-48" aria-hidden="true" />
        <Skeleton className="mt-3 h-8 w-full" aria-hidden="true" />
      </div>
    </section>
  );
}

function HistorySectionSkeleton() {
  return (
    <section className="mt-6">
      <h2 className="text-sm font-medium text-foreground">History</h2>
      <SkeletonList className="mt-3 rounded-xl bg-card" rowClassName="px-3 py-3" lines={2} />
    </section>
  );
}

function DetailStatsHistoryBlock({
  cardTitles,
  stripLabel,
  cardsClassName = "mt-4",
}: Readonly<{
  cardTitles: readonly string[];
  stripLabel: "Last 24 checks" | "Last 24 reads";
  cardsClassName?: string;
}>) {
  return (
    <>
      <div className={cardsClassName}>
        <StatCardsGrid titles={cardTitles} />
      </div>
      <StripPanelSkeleton label={stripLabel} />
      <HistorySectionSkeleton />
    </>
  );
}

function SourceFilterChips() {
  const labels = ["All", "Needs attention", "Healthy"] as const;
  return (
    <div className="mt-4 flex flex-wrap gap-2">
      {labels.map((label, index) => (
        <span
          key={label}
          className={cn(
            "rounded-md px-2.5 py-1 text-sm",
            index === 0
              ? "bg-foreground text-background"
              : "border border-border text-muted-foreground",
          )}
        >
          {label}
        </span>
      ))}
    </div>
  );
}

function ReviewBoardPageSkeleton({
  title,
  description,
  middleStrip = false,
  tableColumns,
}: Readonly<{
  title: string;
  description?: string;
  middleStrip?: boolean;
  tableColumns: readonly string[];
}>) {
  return (
    <div aria-busy="true">
      <header>
        <h1 className="text-2xl font-semibold tracking-tight">{title}</h1>
        {description === undefined ? null : (
          <p className="mt-2 max-w-2xl text-sm leading-snug text-muted-foreground">{description}</p>
        )}
      </header>
      <div className="mt-6">
        <StatCardsGrid titles={BOARD_SUMMARY_CARDS} />
      </div>
      {middleStrip ? <StripPanelSkeleton label="Last 24 checks" /> : null}
      <SourceFilterChips />
      <SkeletonTable columns={tableColumns} className="mt-4" />
    </div>
  );
}

export function ModelsPageSkeleton() {
  return (
    <div aria-busy="true">
      <ModelsPageHeader />
      <div className="mt-8 flex flex-wrap items-center gap-3">
        <fieldset>
          <legend className="sr-only">Lab</legend>
          <div className="flex flex-wrap gap-1.5" role="group" aria-label="filter by lab">
            <span className="rounded-md border border-primary px-2.5 py-1 text-sm text-primary">All</span>
            <Skeleton className="h-8 w-20 rounded-md" aria-hidden="true" />
            <Skeleton className="h-8 w-20 rounded-md" aria-hidden="true" />
            <Skeleton className="h-8 w-20 rounded-md" aria-hidden="true" />
          </div>
        </fieldset>
        <Skeleton
          className="h-9 max-w-[260px] flex-1 basis-[180px] rounded-md"
          aria-hidden="true"
          aria-label="Search models"
        />
      </div>
      <SkeletonTable
        columns={["model", "lab", "status", "follow"]}
        srOnlyColumns={["follow"]}
        className="mt-6"
        caption="Tracked models with their Lab — each row links to that model's record"
      />
    </div>
  );
}

export function LabsPageSkeleton() {
  return (
    <div aria-busy="true">
      <LabsPageHeader />
      <SkeletonList className="mt-8 rounded-xl" rowClassName="flex items-center justify-between gap-4 px-4 py-3" />
    </div>
  );
}

export function FollowingPageSkeleton() {
  return (
    <div aria-busy="true">
      <header>
        <h1 className="text-page-title font-semibold tracking-tight">Following</h1>
        <p className="mt-3 max-w-2xl text-sm leading-6 text-muted-foreground">
          Models and labs you follow show up here. Following a lab does not follow each of its models.
        </p>
      </header>
      <div
        role="tablist"
        aria-label="Following"
        className="mt-8 flex flex-wrap gap-2"
      >
        <span className="rounded-md border border-primary px-2.5 py-1 text-sm text-primary">Labs</span>
        <span className="rounded-md border border-transparent px-2.5 py-1 text-sm text-muted-foreground">
          Models
        </span>
      </div>
      <SkeletonList className="mt-4 rounded-xl" rowClassName="flex items-center gap-3 px-4 py-3" />
    </div>
  );
}

export function AlertsPageSkeleton() {
  return (
    <div aria-busy="true">
      <h1 className="text-page-title font-semibold tracking-tight">Alerts</h1>
      <p className="mt-3 max-w-2xl text-sm leading-6 text-muted-foreground">
        A Follow alert is sent only after a followed Model or Lab gets a published price. A Review item
        does not send one. Email is not on this page.
      </p>
      <div className="mt-8 max-w-md border border-border bg-card">
        <div role="tablist" aria-label="Follow alerts" className="flex border-b border-border">
          <span className="flex-1 border-r border-border bg-primary px-3 py-2 text-center text-sm text-primary-foreground">
            Slack
          </span>
          <span className="flex-1 px-3 py-2 text-center text-sm text-muted-foreground">Discord</span>
        </div>
        <div className="space-y-3 p-4">
          <p className="text-sm text-muted-foreground">Webhook URL</p>
          <Skeleton className="h-9 w-full" aria-hidden="true" />
          <Skeleton className="h-9 w-24" aria-hidden="true" />
        </div>
      </div>
    </div>
  );
}

export function ContributionsPageSkeleton() {
  return (
    <div aria-busy="true">
      <header>
        <h1 className="text-page-title font-semibold tracking-tight">Requests</h1>
        <p className="mt-3 max-w-2xl text-sm leading-6 text-muted-foreground">
          Labs you asked PriceTrail to track.
        </p>
      </header>
      <SkeletonList className="mt-8 rounded-xl" rowClassName="px-4 py-4" lines={2} />
    </div>
  );
}

export function ModelDetailSkeleton() {
  return (
    <div className="space-y-10" aria-busy="true">
      <header>
        <p className="text-sm text-muted-foreground">
          <span>Models</span>
          <span> / </span>
          <Skeleton as="span" className="inline-block h-4 w-24 align-middle" aria-hidden="true" />
        </p>
        <ModelTitleSkeleton />
        <Skeleton className="mt-3 h-4 w-40" aria-hidden="true" />
      </header>
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
        <article className="rounded-xl border border-border bg-card p-4">
          <p className="text-meta text-muted-foreground">Input</p>
          <Skeleton className="mt-2 h-10 w-24" aria-hidden="true" />
          <p className="text-meta text-muted-foreground">/ 1M tokens</p>
        </article>
        <article className="rounded-xl border border-border bg-card p-4">
          <p className="text-meta text-muted-foreground">Output</p>
          <Skeleton className="mt-2 h-10 w-24" aria-hidden="true" />
          <p className="text-meta text-muted-foreground">/ 1M tokens</p>
        </article>
      </div>
      <div>
        <Skeleton className="h-60 w-full rounded-xl border border-border" aria-hidden="true" />
      </div>
      <section>
        <h2 className="text-base font-medium">Change Log</h2>
        <ol className="mt-4 border-l border-border">
          {Array.from({ length: SKELETON_ROWS }, (_, index) => (
            <li key={index} className="relative pb-8 pl-6 last:pb-0">
              <span
                aria-hidden="true"
                className="absolute top-1 left-0 size-2 -translate-x-1/2 rounded-full border border-border bg-background"
              />
              <Bar size="short" />
              <Bar size="long" className="mt-3" />
            </li>
          ))}
        </ol>
      </section>
    </div>
  );
}

function ModelTitleSkeleton() {
  return (
    <div className="mt-3 flex flex-wrap items-center gap-x-3 gap-y-1">
      <Skeleton className="h-9 w-48 max-w-full" aria-hidden="true" />
    </div>
  );
}

export function ReviewQueueSkeleton() {
  const tabs = ["Price changes", "Untracked models", "Retirements"] as const;
  return (
    <div aria-busy="true">
      <ReviewPageHeader />
      <div className="mt-8 border border-border bg-card">
        <div role="tablist" aria-label="Review items" className="flex overflow-x-auto border-b border-border">
          {tabs.map((label, index) => (
            <span
              key={label}
              className={cn(
                "flex shrink-0 items-baseline gap-2 border-r border-border px-3 py-2 text-sm last:border-r-0",
                index === 0 ? "bg-primary text-primary-foreground" : "text-muted-foreground",
              )}
            >
              {label}
              <Skeleton as="span" className="inline-block h-3 w-4" aria-hidden="true" />
            </span>
          ))}
        </div>
        <div className="space-y-4 border-b border-border p-4">
          <Skeleton className="h-9 w-full" aria-hidden="true" aria-label="Search by model name" />
          <div className="flex flex-wrap gap-1.5">
            <Skeleton className="h-8 w-16 rounded-md" aria-hidden="true" />
            <Skeleton className="h-8 w-20 rounded-md" aria-hidden="true" />
          </div>
        </div>
        <SkeletonList bordered={false} rowClassName="px-4 py-4" lines={3} />
      </div>
    </div>
  );
}

export function ReviewDetailSkeleton() {
  return (
    <div className="space-y-8" aria-busy="true">
      <header>
        <p className="text-sm text-muted-foreground">
          <Link href="/review" className="hover:text-foreground">
            Review
          </Link>
        </p>
        <Skeleton className="mt-3 h-9 w-56 max-w-full" aria-hidden="true" />
        <Bar size="short" className="mt-3" />
      </header>
      <div className="grid items-start gap-10 lg:grid-cols-[minmax(0,1fr)_22rem]">
        <div className="min-w-0 space-y-8">
          <section className="space-y-2">
            <Bar size="short" />
            <Bar size="long" />
            <Bar size="short" />
          </section>
          <div className="overflow-x-auto rounded-xl border border-border">
            <table className="w-full min-w-[40rem] border-collapse text-left text-sm">
              <thead className="text-muted-foreground">
                <tr className="border-b border-border">
                  <th className="px-4 py-3 font-medium">Dimension</th>
                  <th className="px-4 py-3 text-right font-medium">USD per 1M tokens</th>
                  <th className="px-4 py-3 font-medium">Schedule</th>
                  <th className="px-4 py-3 font-medium">Row source</th>
                </tr>
              </thead>
              <tbody>
                {Array.from({ length: SKELETON_ROWS }, (_, index) => (
                  <tr key={index} className="border-b border-border last:border-b-0">
                    <td className="px-4 py-3">
                      <Bar size="short" />
                    </td>
                    <td className="px-4 py-3 text-right">
                      <Bar size="short" />
                    </td>
                    <td className="px-4 py-3">
                      <Bar size="short" />
                    </td>
                    <td className="px-4 py-3">
                      <Bar size="short" />
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
        <div className="space-y-4">
          <Skeleton className="h-16 w-full border-l-2 border-l-status-warning pl-3" aria-hidden="true" />
          <Bar size="long" />
          <Bar size="long" />
          <Skeleton className="h-24 w-full rounded-md border border-border" aria-hidden="true" />
          <div className="flex flex-col gap-2">
            <Skeleton className="h-9 w-full" aria-hidden="true" />
            <Skeleton className="h-9 w-full" aria-hidden="true" />
          </div>
        </div>
      </div>
    </div>
  );
}

const SOURCES_BOARD_DESCRIPTION =
  "Official pricing pages are checked every 6 hours, parsed, and archived on Wayback. A warning here never publishes a price. Model lists and witnesses live under Signals.";

const SIGNALS_BOARD_DESCRIPTION =
  "Official model lists name models and retirements. Witnesses are third-party price lists. None of these publish a price.";

const SOURCE_TABLE_COLUMNS = ["Source", "Last check", "Last change", "Last snapshot"] as const;

export function ReviewListPageSkeleton({ title }: Readonly<{ title: string }>) {
  const description = title === "Signals" ? SIGNALS_BOARD_DESCRIPTION : SOURCES_BOARD_DESCRIPTION;
  return (
    <ReviewBoardPageSkeleton
      title={title}
      description={description}
      tableColumns={SOURCE_TABLE_COLUMNS}
    />
  );
}

export function WitnessHistorySkeleton() {
  return (
    <div aria-busy="true">
      <nav className="text-sm text-muted-foreground">
        <Link href="/review/signals" className="underline-offset-4 hover:text-foreground hover:underline">
          Signals
        </Link>
        <span aria-hidden="true"> / </span>
        <Skeleton className="inline-block h-4 w-24" aria-hidden="true" />
      </nav>
      <div className="mt-2 flex flex-wrap items-start justify-between gap-3">
        <div className="min-w-0">
          <Skeleton className="h-8 w-48 max-w-full" aria-hidden="true" />
          <Bar size="long" className="mt-1" />
        </div>
        <Skeleton className="h-7 w-24" aria-hidden="true" />
      </div>
      <div className="mt-3 flex flex-wrap gap-2">
        <Skeleton className="h-8 w-28 rounded-full" aria-hidden="true" />
        <Skeleton className="h-8 w-20 rounded-full" aria-hidden="true" />
      </div>
      <DetailStatsHistoryBlock
        cardTitles={["Reads", "Visits that held", "Latest read", "Disagreements"]}
        stripLabel="Last 24 reads"
      />
    </div>
  );
}

const SOURCE_DETAIL_STAT_CARDS = [
  "Checks",
  "Visits that held",
  "Last price change",
  "Wayback snapshots",
] as const;

export function ReviewHistorySkeleton({ title }: Readonly<{ title: string }>) {
  return (
    <div aria-busy="true">
      <nav className="text-sm text-muted-foreground">
        <Link
          href="/review/sources"
          className="underline-offset-4 hover:text-foreground hover:underline"
        >
          Sources
        </Link>
        <span aria-hidden="true"> / </span>
        <span className="text-foreground">{title}</span>
      </nav>
      <SourceHostSkeleton />
      <div className="mt-3 flex flex-wrap gap-2">
        <Skeleton className="h-8 w-28 rounded-full" aria-hidden="true" />
        <Skeleton className="h-8 w-20 rounded-full" aria-hidden="true" />
        <Skeleton className="h-8 w-24 rounded-full" aria-hidden="true" />
      </div>
      <h2 className="sr-only">Source statistics</h2>
      <DetailStatsHistoryBlock cardTitles={SOURCE_DETAIL_STAT_CARDS} stripLabel="Last 24 checks" />
    </div>
  );
}

function SourceHostSkeleton() {
  return (
    <div className="mt-2 flex flex-wrap items-start justify-between gap-3">
      <div className="min-w-0">
        <Skeleton className="h-8 w-56 max-w-full" aria-hidden="true" />
        <Bar size="long" className="mt-1" />
      </div>
      <Skeleton className="h-7 w-24" aria-hidden="true" />
    </div>
  );
}

export function AccountsPageSkeleton() {
  return (
    <div aria-busy="true">
      <AccountsPageHeader />
      <SkeletonTable
        columns={["Name", "Email", "Last active", "Registered"]}
        className="mt-8"
      />
    </div>
  );
}

export function RequestsPageSkeleton() {
  return (
    <div aria-busy="true">
      <RequestsPageHeader />
      <SkeletonList className="mt-8 rounded-xl" rowClassName="px-4 py-4" lines={3} />
    </div>
  );
}

export function PriceReportsPageSkeleton() {
  return (
    <div aria-busy="true">
      <PriceReportsPageHeader />
      <SkeletonList className="mt-8 rounded-xl" rowClassName="px-4 py-4" lines={3} />
    </div>
  );
}

export function SignInChoicesSkeleton() {
  return (
    <div className="flex flex-col items-start gap-3" aria-busy="true">
      <Skeleton className="h-9 w-48" aria-hidden="true" />
      <Skeleton className="h-9 w-48" aria-hidden="true" />
    </div>
  );
}
