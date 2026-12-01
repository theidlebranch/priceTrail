import { ModelsPageHeader } from "@/components/models-page-header";
import { LabsPageHeader } from "@/components/labs-page-header";
import { ReviewPageHeader } from "@/components/review-page-header";
import { AccountsPageHeader } from "@/components/account-list";
import { RequestsPageHeader } from "@/components/lab-request-list";
import { Skeleton } from "@/components/ui/skeleton";

function RowBars({ count, className }: { count: number; className?: string }) {
  return (
    <div className={className}>
      {Array.from({ length: count }, (_, index) => (
        <Skeleton key={index} className="h-12 w-full border-b border-border last:border-b-0" />
      ))}
    </div>
  );
}

function ChipRow({ count }: { count: number }) {
  return (
    <div className="flex flex-wrap gap-2">
      {Array.from({ length: count }, (_, index) => (
        <Skeleton key={index} className="h-8 w-20" />
      ))}
    </div>
  );
}

export function ModelsPageSkeleton() {
  return (
    <div aria-busy="true">
      <ModelsPageHeader />
      <div className="mt-8 flex flex-wrap items-center gap-3">
        <ChipRow count={3} />
        <Skeleton className="h-8 max-w-[260px] flex-1 basis-[180px]" />
      </div>
      <div className="mt-6 overflow-hidden border border-border">
        <Skeleton className="h-10 w-full border-b border-border" />
        <RowBars count={6} />
      </div>
    </div>
  );
}

export function LabsPageSkeleton() {
  return (
    <div aria-busy="true">
      <LabsPageHeader />
      <div className="mt-8 overflow-hidden border border-border">
        <RowBars count={4} />
      </div>
    </div>
  );
}

export function FollowingPageSkeleton() {
  return (
    <div aria-busy="true">
      <h1 className="text-page-title font-semibold tracking-tight">Following</h1>
      <p className="mt-3 max-w-2xl text-sm leading-6 text-muted-foreground">
        Models and labs you follow show up here. Following a lab does not follow each of its models.
      </p>
      <div className="mt-8 flex gap-2 border-b border-border pb-0">
        <Skeleton className="h-9 w-16" />
        <Skeleton className="h-9 w-20" />
      </div>
      <div className="mt-6 overflow-hidden rounded-xl border border-border">
        <RowBars count={4} />
      </div>
    </div>
  );
}

export function AlertsPageSkeleton() {
  return (
    <div aria-busy="true">
      <h1 className="text-page-title font-semibold tracking-tight">Alerts</h1>
      <div className="mt-3 max-w-2xl space-y-2">
        <Skeleton className="h-4 w-full" />
        <Skeleton className="h-4 w-[80%]" />
      </div>
      <div className="mt-8 max-w-md border border-border">
        <div className="flex border-b border-border">
          <Skeleton className="h-10 flex-1 border-r border-border" />
          <Skeleton className="h-10 flex-1" />
        </div>
        <div className="space-y-3 p-4">
          <Skeleton className="h-4 w-28" />
          <Skeleton className="h-9 w-full" />
          <Skeleton className="h-8 w-16" />
        </div>
      </div>
    </div>
  );
}

export function ContributionsPageSkeleton() {
  return (
    <div aria-busy="true">
      <h1 className="text-page-title font-semibold tracking-tight">Requests</h1>
      <Skeleton className="mt-3 h-4 w-72 max-w-full" />
      <div className="mt-8 overflow-hidden border border-border">
        <RowBars count={4} />
      </div>
    </div>
  );
}

export function ModelDetailSkeleton() {
  return (
    <div className="space-y-10" aria-busy="true">
      <header>
        <Skeleton className="h-4 w-48" />
        <Skeleton className="mt-3 h-9 w-64 max-w-full" />
        <Skeleton className="mt-3 h-4 w-40" />
      </header>
      <div className="grid gap-4 sm:grid-cols-2">
        <Skeleton className="h-28 w-full border border-border" />
        <Skeleton className="h-28 w-full border border-border" />
      </div>
      <Skeleton className="h-[240px] w-full border border-border" />
      <div className="space-y-3">
        <Skeleton className="h-5 w-28" />
        <RowBars count={3} className="border-l border-border pl-6" />
      </div>
    </div>
  );
}

export function ReviewQueueSkeleton() {
  return (
    <div aria-busy="true">
      <ReviewPageHeader />
      <div className="mt-8 border border-border">
        <div className="flex border-b border-border">
          {Array.from({ length: 4 }, (_, index) => (
            <Skeleton key={index} className="h-10 flex-1 border-r border-border last:border-r-0" />
          ))}
        </div>
        <RowBars count={5} />
      </div>
    </div>
  );
}

export function ReviewDetailSkeleton() {
  return (
    <div className="space-y-8" aria-busy="true">
      <header>
        <Skeleton className="h-4 w-16" />
        <Skeleton className="mt-3 h-9 w-56 max-w-full" />
        <Skeleton className="mt-3 h-4 w-28" />
      </header>
      <div className="grid items-start gap-10 lg:grid-cols-[minmax(0,1fr)_22rem]">
        <div className="min-w-0 space-y-8">
          <div className="space-y-2">
            <Skeleton className="h-4 w-24" />
            <Skeleton className="h-4 w-full" />
            <Skeleton className="h-3 w-40" />
          </div>
          <div className="overflow-hidden border border-border">
            <Skeleton className="h-10 w-full border-b border-border" />
            <RowBars count={4} />
          </div>
        </div>
        <div className="space-y-4">
          <Skeleton className="h-16 w-full" />
          <Skeleton className="h-4 w-full" />
          <Skeleton className="h-4 w-[83%]" />
          <Skeleton className="h-24 w-full border border-border" />
          <div className="flex gap-2">
            <Skeleton className="h-9 w-24" />
            <Skeleton className="h-9 w-24" />
          </div>
        </div>
      </div>
    </div>
  );
}

export function ReviewListPageSkeleton({ title, compact = false }: { title: string; compact?: boolean }) {
  return (
    <div aria-busy="true">
      <h1
        className={
          compact ? "text-2xl font-semibold tracking-tight" : "text-page-title font-semibold tracking-tight"
        }
      >
        {title}
      </h1>
      <div className={`grid gap-2 ${compact ? "mt-4 sm:grid-cols-2 lg:grid-cols-4" : "mt-6 gap-4 sm:grid-cols-3"}`}>
        <Skeleton className={`w-full border border-border ${compact ? "h-16" : "h-20"}`} />
        <Skeleton className={`w-full border border-border ${compact ? "h-16" : "h-20"}`} />
        <Skeleton className={`w-full border border-border ${compact ? "h-16" : "h-20"}`} />
        {compact ? <Skeleton className="h-16 w-full border border-border" /> : null}
      </div>
      <div className={`overflow-hidden border border-border ${compact ? "mt-4" : "mt-8"}`}>
        <Skeleton className="h-10 w-full border-b border-border" />
        <RowBars count={5} />
      </div>
    </div>
  );
}

export function WitnessHistorySkeleton() {
  return (
    <div aria-busy="true">
      <h1 className="text-page-title font-semibold tracking-tight">Witness history</h1>
      <Skeleton className="mt-4 h-4 w-full max-w-xl" />
      <Skeleton className="mt-3 h-4 w-48" />
      <Skeleton className="mt-3 h-4 w-full max-w-lg" />
      <div className="mt-8 overflow-hidden border border-border">
        <RowBars count={4} />
      </div>
      <Skeleton className="mt-12 h-5 w-28" />
      <div className="mt-3 overflow-hidden border border-border">
        <RowBars count={3} />
      </div>
    </div>
  );
}

export function ReviewHistorySkeleton({
  title,
  compact = false,
}: {
  title: string;
  compact?: boolean;
}) {
  return (
    <div aria-busy="true">
      <h1
        className={
          compact ? "text-2xl font-semibold tracking-tight" : "text-page-title font-semibold tracking-tight"
        }
      >
        {title}
      </h1>
      <div
        className={`grid gap-2 ${compact ? "mt-4 sm:grid-cols-2 lg:grid-cols-4" : "mt-6 gap-4 sm:grid-cols-3"}`}
      >
        <Skeleton className={`w-full border border-border ${compact ? "h-16" : "h-20"}`} />
        <Skeleton className={`w-full border border-border ${compact ? "h-16" : "h-20"}`} />
        <Skeleton className={`w-full border border-border ${compact ? "h-16" : "h-20"}`} />
        {compact ? <Skeleton className="h-16 w-full border border-border" /> : null}
      </div>
      <Skeleton className={`w-full border border-border ${compact ? "mt-4 h-16" : "mt-6 h-24"}`} />
      <div className={`overflow-hidden border border-border ${compact ? "mt-4" : "mt-8"}`}>
        <Skeleton className="h-10 w-full border-b border-border" />
        <RowBars count={6} />
      </div>
    </div>
  );
}

export function AccountsPageSkeleton() {
  return (
    <div aria-busy="true">
      <AccountsPageHeader />
      <div className="mt-8 overflow-hidden border border-border">
        <Skeleton className="h-10 w-full border-b border-border" />
        <RowBars count={5} />
      </div>
    </div>
  );
}

export function RequestsPageSkeleton() {
  return (
    <div aria-busy="true">
      <RequestsPageHeader />
      <div className="mt-8 overflow-hidden border border-border">
        <RowBars count={4} />
      </div>
    </div>
  );
}

export function SignInChoicesSkeleton() {
  return (
    <div className="flex flex-wrap gap-3" aria-busy="true">
      <Skeleton className="h-10 w-48" />
      <Skeleton className="h-10 w-48" />
    </div>
  );
}

export function PlaceholderPageSkeleton({ title }: { title: string }) {
  return (
    <div className="px-4 py-12 sm:px-6 lg:px-10" aria-busy="true">
      <h1 className="text-page-title font-semibold tracking-tight">{title}</h1>
      <div className="mt-3 max-w-2xl space-y-2">
        <Skeleton className="h-4 w-full" />
        <Skeleton className="h-4 w-[75%]" />
      </div>
    </div>
  );
}
