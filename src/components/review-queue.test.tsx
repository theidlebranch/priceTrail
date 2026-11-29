import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it } from "vitest";
import type { OfficialCandidateListEntry } from "@/app/review/official-candidate-view";
import type { ReviewListEntry } from "@/app/review/review-list";
import { ReviewQueue } from "@/components/review-queue";

afterEach(() => {
  cleanup();
});

const fable: ReviewListEntry = {
  href: "/review/items/11",
  labName: "Anthropic",
  modelName: "Claude Fable 5.1",
  sourceUrl: "https://docs.anthropic.com/en/docs/about-claude/pricing",
  fetchedAtText: "2026-11-06 14:04:00 UTC",
  reviewNote: "Cache write looks new.",
};

const argon: OfficialCandidateListEntry = {
  href: "/review/candidates/4",
  kind: "untracked_model",
  labName: "Google",
  modelName: "Gemini 4 Argon",
  sourceUrl: "https://aistudio.google.com/docs/pricing.md?hl=en",
  firstSeenText: "2026-11-13 16:30:00 UTC",
};

const sonnet: OfficialCandidateListEntry = {
  href: "/review/candidates/5",
  kind: "retirement",
  labName: "Anthropic",
  modelName: "Claude Sonnet",
  sourceUrl: "https://docs.anthropic.com/en/docs/about-claude/pricing",
  firstSeenText: "2026-11-13 16:31:00 UTC",
};

const mythos: OfficialCandidateListEntry = {
  href: "/review/candidates/6",
  kind: "absence",
  labName: "Anthropic",
  modelName: "Claude Mythos 5.1",
  sourceUrl: "https://docs.anthropic.com/en/docs/about-claude/pricing",
  firstSeenText: "2026-11-13 16:32:00 UTC",
};

describe("ReviewQueue", () => {
  it("opens Price changes first when that list has rows", () => {
    render(<ReviewQueue priceChanges={[fable]} candidates={[argon, sonnet, mythos]} />);

    expect(screen.getByRole("heading", { name: "Review" })).toBeTruthy();
    expect(screen.getByText("Waiting Review items. A Price change is not a published price.")).toBeTruthy();
    expect(screen.getByText("1 waiting")).toBeTruthy();
    expect(screen.getByRole("link", { name: "Source health" }).getAttribute("href")).toBe("/review/sources");
    expect(screen.getByRole("tab", { name: "Price changes 1" }).getAttribute("aria-selected")).toBe("true");
    expect(screen.getByRole("link", { name: /Claude Fable 5\.1/ }).getAttribute("href")).toBe("/review/items/11");
    expect(screen.queryByRole("link", { name: /Gemini 4 Argon/ })).toBeNull();
  });

  it("keeps search on Price changes and leaves the other lists alone", () => {
    render(<ReviewQueue priceChanges={[fable]} candidates={[argon]} />);

    fireEvent.change(screen.getByRole("searchbox", { name: "Search by model name" }), {
      target: { value: "zzzz" },
    });

    expect(screen.getByText("Nothing matches.")).toBeTruthy();
    expect(screen.getByText("1 waiting")).toBeTruthy();

    fireEvent.click(screen.getByRole("tab", { name: "Untracked models 1" }));

    expect(screen.queryByRole("searchbox", { name: "Search by model name" })).toBeNull();
    expect(screen.getByRole("link", { name: /Gemini 4 Argon/ }).getAttribute("href")).toBe(
      "/review/candidates/4",
    );
    expect(screen.getByText("Add and publish creates the Model and publishes the price from that page.")).toBeTruthy();
  });

  it("opens the first kind that has rows when Price changes are empty", () => {
    render(<ReviewQueue priceChanges={[]} candidates={[sonnet, mythos]} />);

    expect(screen.getByText("0 waiting")).toBeTruthy();
    expect(screen.getByRole("tab", { name: "Retirements 1" }).getAttribute("aria-selected")).toBe("true");
    expect(screen.getByRole("link", { name: /Claude Sonnet/ })).toBeTruthy();
    expect(screen.getByText("Accept marks the Model Retired and does not publish a price.")).toBeTruthy();
    expect(screen.queryByText("Nothing is waiting for review.")).toBeNull();

    fireEvent.click(screen.getByRole("tab", { name: "Absences 1" }));

    expect(screen.getByRole("link", { name: /Claude Mythos 5\.1/ })).toBeTruthy();
    expect(screen.getByText("Accept marks the Model Retired. The published price stays.")).toBeTruthy();
    expect(screen.queryByRole("link", { name: /Claude Sonnet/ })).toBeNull();
  });

  it("stays on Price changes when every list is empty", () => {
    render(<ReviewQueue priceChanges={[]} candidates={[]} />);

    expect(screen.getByRole("tab", { name: "Price changes 0" }).getAttribute("aria-selected")).toBe("true");
    expect(screen.getByText("Nothing is waiting for review.")).toBeTruthy();
    expect(screen.queryByRole("searchbox")).toBeNull();
    expect(screen.getByRole("link", { name: "Source health" })).toBeTruthy();
  });
});
