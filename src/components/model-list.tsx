"use client";

import { useState } from "react";
import Link from "next/link";
import type { FollowFormState } from "@/app/follows/follow-action";
import { modelFollowKey, type ModelListEntry } from "@/app/models/model-list-entries";
import { FollowStar } from "@/components/follow-star";
import { ModelsPageHeader } from "@/components/models-page-header";
import { Input } from "@/components/ui/input";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { cn } from "@/lib/utils";

/**
 * The checked list. Prices stay off this page. The detail route owns them.
 * An empty array is a successful read that found no models.
 * Search and lab chips filter the rows already loaded. They do not ask
 * the database for a new list.
 */
export function ModelList({
  entries,
  initialQuery = "",
  signedIn,
  followedKeys,
  followAction,
}: {
  entries: readonly ModelListEntry[];
  initialQuery?: string;
  signedIn: boolean;
  followedKeys: readonly string[];
  followAction: (previous: FollowFormState, formData: FormData) => Promise<FollowFormState>;
}) {
  const [query, setQuery] = useState(initialQuery);
  const [lab, setLab] = useState<string | null>(null);
  const visible = visibleEntries(entries, query, lab);

  return (
    <div>
      <ModelsPageHeader count={entries.length} />
      {entries.length === 0 ? (
        <p className="mt-8 text-sm text-muted-foreground">No models are tracked yet.</p>
      ) : (
        <>
          <div className="mt-8 flex flex-wrap items-center gap-3">
            <LabChips entries={entries} selected={lab} onSelect={setLab} />
            <Input
              type="search"
              aria-label="Search models"
              placeholder="Search models"
              value={query}
              onChange={(event) => setQuery(event.target.value)}
              className="h-auto max-w-[260px] flex-1 basis-[180px] text-[0.78rem] leading-[1.55]"
            />
            <span className="font-mono text-[0.78rem] text-tertiary-foreground" aria-live="polite">
              {visible.length === entries.length
                ? null
                : `${visible.length} shown`}
            </span>
          </div>
          {visible.length === 0 ? (
            <p className="mt-6 text-sm text-muted-foreground">No models match.</p>
          ) : (
            <div className="mt-6">
              <Table>
                <caption className="sr-only">
                  Tracked models with their Lab — each row links to that model&apos;s record
                </caption>
                <TableHeader>
                  <TableRow className="hover:bg-transparent">
                    <TableHead scope="col">model</TableHead>
                    <TableHead scope="col">lab</TableHead>
                    <TableHead scope="col">status</TableHead>
                    <TableHead scope="col" className="w-12 text-right">
                      <span className="sr-only">follow</span>
                    </TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {visible.map((entry) => (
                    <TableRow key={entry.href}>
                      <TableCell>
                        <Link
                          href={entry.href}
                          aria-label={
                            entry.retired
                              ? `${entry.modelName}, ${entry.labName}, Retired`
                              : `${entry.modelName}, ${entry.labName}`
                          }
                          className="font-medium text-foreground underline decoration-hair underline-offset-2 hover:decoration-foreground"
                        >
                          {entry.modelName}
                        </Link>
                      </TableCell>
                      <TableCell className="text-muted-foreground">{entry.labName}</TableCell>
                      <TableCell>
                        {entry.retired ? (
                          <span className="inline-flex border border-border bg-secondary px-1.5 py-0.5 text-[0.7rem] text-tertiary-foreground">
                            Retired
                          </span>
                        ) : (
                          <span className="text-tertiary-foreground">tracked</span>
                        )}
                      </TableCell>
                      <TableCell className="w-12 text-right">
                        <FollowStar
                          name={entry.modelName}
                          kind="model"
                          followed={followedKeys.includes(modelFollowKey(entry.labSlug, entry.modelSlug))}
                          signedIn={signedIn}
                          labSlug={entry.labSlug}
                          modelSlug={entry.modelSlug}
                          action={followAction}
                        />
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </div>
          )}
        </>
      )}
      {signedIn ? null : (
        <p className="mt-8 text-sm leading-6 text-muted-foreground">
          <Link href="/sign-in" className="text-primary">
            Sign in
          </Link>{" "}
          to follow a model.
        </p>
      )}
    </div>
  );
}

function visibleEntries(
  entries: readonly ModelListEntry[],
  query: string,
  lab: string | null,
): ModelListEntry[] {
  const needle = query.trim().toLowerCase();
  return entries.filter((entry) => {
    const nameMatches = needle.length === 0 || entry.modelName.toLowerCase().includes(needle);
    const labMatches = lab === null || entry.labName === lab;
    return nameMatches && labMatches;
  });
}

function labsInOrder(entries: readonly ModelListEntry[]): { name: string; count: number }[] {
  const counts = new Map<string, number>();
  for (const entry of entries) {
    counts.set(entry.labName, (counts.get(entry.labName) ?? 0) + 1);
  }
  return [...counts.entries()].map(([name, count]) => ({ name, count }));
}

function LabChips({
  entries,
  selected,
  onSelect,
}: {
  entries: readonly ModelListEntry[];
  selected: string | null;
  onSelect: (lab: string | null) => void;
}) {
  const labs = labsInOrder(entries);

  return (
    <fieldset>
      <legend className="sr-only">Lab</legend>
      <div className="flex flex-wrap gap-1.5" role="group" aria-label="filter by lab">
        <LabChip
          label="All"
          count={entries.length}
          checked={selected === null}
          onSelect={() => onSelect(null)}
        />
        {labs.map((lab) => (
          <LabChip
            key={lab.name}
            label={lab.name}
            count={lab.count}
            checked={selected === lab.name}
            onSelect={() => onSelect(lab.name)}
          />
        ))}
      </div>
    </fieldset>
  );
}

function LabChip({
  label,
  count,
  checked,
  onSelect,
}: {
  label: string;
  count: number;
  checked: boolean;
  onSelect: () => void;
}) {
  return (
    <label
      className={cn(
        "relative inline-flex cursor-pointer items-center gap-1.5 border-2 border-border px-2.5 py-1 font-mono text-[0.78rem] shadow-[var(--shadow-sm)]",
        checked ? "bg-primary text-primary-foreground" : "bg-card text-foreground hover:bg-muted",
      )}
    >
      <input
        type="radio"
        name="model-lab"
        className="absolute inset-0 cursor-pointer opacity-0"
        checked={checked}
        onChange={onSelect}
        value={label}
        aria-label={`${label} ${count}`}
      />
      {label}
      <span className={cn("tabular-nums", checked ? "opacity-90" : "text-tertiary-foreground")}>
        {count}
      </span>
    </label>
  );
}
