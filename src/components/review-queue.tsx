"use client";

import { useRef, useState, type Ref } from "react";
import Link from "next/link";
import { ChevronRight } from "lucide-react";
import type { OfficialCandidateListEntry } from "@/app/review/official-candidate-view";
import type { ReviewListEntry } from "@/app/review/review-list";
import { ReviewList } from "@/components/review-list";
import { ReviewPageHeader } from "@/components/review-page-header";
import { cn } from "@/lib/utils";

/**
 * One queue, four kinds. The two lists stay separate: Price changes
 * come from one read, and the other three kinds come from the other.
 * The open tab is client state only and does not add a route.
 */

type TabId = "price_change" | "untracked_model" | "retirement" | "absence";

const tabs: readonly { id: TabId; label: string }[] = [
  { id: "price_change", label: "Price changes" },
  { id: "untracked_model", label: "Untracked models" },
  { id: "retirement", label: "Retirements" },
  { id: "absence", label: "Absences" },
];

export function ReviewQueue({
  priceChanges,
  candidates,
}: {
  priceChanges: readonly ReviewListEntry[];
  candidates: readonly OfficialCandidateListEntry[];
}) {
  const untracked = candidates.filter((entry) => entry.kind === "untracked_model");
  const retirements = candidates.filter((entry) => entry.kind === "retirement");
  const absences = candidates.filter((entry) => entry.kind === "absence");
  const counts: Record<TabId, number> = {
    price_change: priceChanges.length,
    untracked_model: untracked.length,
    retirement: retirements.length,
    absence: absences.length,
  };
  const waitingTotal =
    priceChanges.length + untracked.length + retirements.length + absences.length;
  const [tab, setTab] = useState<TabId>(() => firstOpenTab(counts));
  const tabRefs = useRef<(HTMLButtonElement | null)[]>([]);

  return (
    <div>
      <ReviewPageHeader count={waitingTotal} />
      <div className="mt-8 border border-border bg-card">
        <div
          role="tablist"
          aria-label="Review items"
          className="flex overflow-x-auto border-b border-border"
          onKeyDown={(event) => {
            if (event.key !== "ArrowLeft" && event.key !== "ArrowRight") return;
            event.preventDefault();
            const index = tabs.findIndex((item) => item.id === tab);
            const next =
              event.key === "ArrowRight" ? (index + 1) % tabs.length : (index - 1 + tabs.length) % tabs.length;
            tabRefs.current[next]?.focus();
          }}
        >
          {tabs.map((item, index) => (
            <QueueTab
              key={item.id}
              ref={(node) => {
                tabRefs.current[index] = node;
              }}
              label={item.label}
              count={counts[item.id]}
              selected={tab === item.id}
              controls={`review-${item.id}`}
              onSelect={() => setTab(item.id)}
            />
          ))}
        </div>
        <div role="tabpanel" id={`review-${tab}`} aria-labelledby={`review-${tab}-tab`}>
          {tab === "price_change" ? <ReviewList entries={priceChanges} /> : null}
          {tab === "untracked_model" ? (
            <KindList
              entries={untracked}
              empty="No untracked models are waiting."
              note="An official pricing page can Add and publish. A Witness or model list uses Approve and adds the model with no price."
            />
          ) : null}
          {tab === "retirement" ? (
            <KindList
              entries={retirements}
              empty="No Retirements are waiting."
              note="Accept marks the Model Retired and does not publish a price."
            />
          ) : null}
          {tab === "absence" ? (
            <KindList
              entries={absences}
              empty="No Absences are waiting."
              note="Accept marks the Model Retired. The published price stays."
            />
          ) : null}
        </div>
      </div>
    </div>
  );
}

function firstOpenTab(counts: Record<TabId, number>): TabId {
  return tabs.find((item) => counts[item.id] > 0)?.id ?? "price_change";
}

function QueueTab({
  ref,
  label,
  count,
  selected,
  controls,
  onSelect,
}: {
  ref: Ref<HTMLButtonElement>;
  label: string;
  count: number;
  selected: boolean;
  controls: string;
  onSelect: () => void;
}) {
  return (
    <button
      ref={ref}
      type="button"
      role="tab"
      id={`${controls}-tab`}
      aria-controls={controls}
      aria-selected={selected}
      aria-label={`${label} ${count}`}
      tabIndex={selected ? 0 : -1}
      className={cn(
        "flex shrink-0 items-baseline gap-2 border-r border-border px-3 py-2 text-sm last:border-r-0 focus-visible:outline-none focus-visible:ring-3 focus-visible:ring-ring/50",
        selected ? "bg-primary text-primary-foreground" : "text-muted-foreground",
      )}
      onClick={onSelect}
      onFocus={onSelect}
    >
      <span>{label}</span>
      <span className="text-xs tabular-nums">{count}</span>
    </button>
  );
}

function KindList({
  entries,
  empty,
  note,
}: {
  entries: readonly OfficialCandidateListEntry[];
  empty: string;
  note: string;
}) {
  if (entries.length === 0) {
    return <p className="p-4 text-sm text-muted-foreground">{empty}</p>;
  }

  return (
    <div>
      <p className="border-b border-border p-4 text-sm leading-6 text-muted-foreground">{note}</p>
      <ul>
        {entries.map((entry) => (
          <li key={entry.href} className="border-b border-border last:border-b-0">
            <Link
              href={entry.href}
              className="flex items-start justify-between gap-4 px-4 py-4 hover:bg-secondary"
            >
              <span className="min-w-0">
                <span className="flex flex-wrap items-baseline gap-x-3 gap-y-1">
                  <span className="font-medium text-foreground">{entry.modelName}</span>
                  <span className="text-muted-foreground">{entry.labName}</span>
                </span>
                <span className="mt-1 block font-mono text-sm text-tertiary-foreground">{entry.firstSeenText}</span>
                <span className="mt-1 block font-mono text-sm break-all text-muted-foreground">{entry.sourceUrl}</span>
              </span>
              <ChevronRight className="mt-0.5 size-4 shrink-0 text-tertiary-foreground" aria-hidden="true" />
            </Link>
          </li>
        ))}
      </ul>
    </div>
  );
}
