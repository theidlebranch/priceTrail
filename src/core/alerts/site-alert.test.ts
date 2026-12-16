import { describe, expect, it } from "vitest";
import {
  eventsFromVisit,
  priceAlertEvents,
  siteAlertLines,
  type SiteAlertEvent,
} from "@/core/alerts/site-alert";

describe("siteAlertLines", () => {
  it("names the lab and the event, and uses the known lab names", () => {
    const lines = siteAlertLines([
      { kind: "new_model", lab: "anthropic", model: "Claude Example" },
      { kind: "retirement", lab: "openai", model: "gpt-6-sol" },
      { kind: "retirement", lab: "google", model: "Gemini Example" },
      { kind: "parser_suspect", lab: "anthropic" },
      { kind: "price_change", lab: "anthropic", model: "Claude Fable 5.1" },
      { kind: "price_published", lab: "OpenAI", model: "gpt-6-sol" },
    ]);

    expect(lines).toBe(
      [
        "Anthropic: Claude Example is an untracked model waiting for review.",
        "OpenAI: gpt-6-sol may be retired and is waiting for review.",
        "Google: Gemini Example may be retired and is waiting for review.",
        "Anthropic: the pricing page could not be read.",
        "Anthropic: Claude Fable 5.1 has a price change waiting for review.",
        "OpenAI: gpt-6-sol has a new published price.",
      ].join("\n"),
    );
    expect(lines).not.toMatch(/http/i);
    expect(lines).not.toMatch(/\$/);
    expect(lines.toLowerCase()).not.toContain("webhook");
  });

  it("returns no text when there is nothing to say", () => {
    expect(siteAlertLines([])).toBe("");
  });

  it("refuses a blank lab or a blank model", () => {
    expect(() => siteAlertLines([{ kind: "parser_suspect", lab: "  " }])).toThrow(/alert lab is empty/);
    expect(() =>
      siteAlertLines([{ kind: "new_model", lab: "anthropic", model: "  " }]),
    ).toThrow(/alert model is empty/);
    expect(() =>
      siteAlertLines([{ kind: "price_change", lab: "anthropic", model: "  " }]),
    ).toThrow(/alert model is empty/);
  });

  it("names a waiting price change without an amount or a page address", () => {
    const lines = siteAlertLines([
      { kind: "price_change", lab: "anthropic", model: "Claude Fable 5.1" },
    ]);
    expect(lines).toBe("Anthropic: Claude Fable 5.1 has a price change waiting for review.");
    expect(lines).not.toMatch(/\$/);
    expect(lines).not.toMatch(/http/i);
  });
});

describe("eventsFromVisit", () => {
  it("turns a suspect visit and the cards that visit opened into alert events", () => {
    expect(
      eventsFromVisit("anthropic", "parser_suspect", [
        { kind: "untracked_model", modelName: "Claude Example", modelSlug: "claude-example" },
        { kind: "retirement", modelName: "", modelSlug: "old-model" },
        { kind: "retirement", modelName: "Gone Model", modelSlug: "gone-model" },
      ]),
    ).toEqual([
      { kind: "parser_suspect", lab: "anthropic" },
      { kind: "new_model", lab: "anthropic", model: "Claude Example" },
      { kind: "retirement", lab: "anthropic", model: "old-model" },
      { kind: "retirement", lab: "anthropic", model: "Gone Model" },
    ] satisfies SiteAlertEvent[]);
  });

  it("says nothing for an unchanged page or a failed download when no card opened", () => {
    expect(eventsFromVisit("openai", "unchanged", [])).toEqual([]);
    expect(eventsFromVisit("openai", "fetch_error", [])).toEqual([]);
  });

  it("skips a card that has no name and no slug", () => {
    expect(
      eventsFromVisit("google", "changed", [
        { kind: "untracked_model", modelName: "  ", modelSlug: " " },
      ]),
    ).toEqual([]);
  });

  it("adds one price change and skips a blank name", () => {
    expect(
      eventsFromVisit(
        "anthropic",
        "changed",
        [],
        [{ modelName: "Claude Fable 5.1" }, { modelName: "  " }],
      ),
    ).toEqual([
      { kind: "price_change", lab: "anthropic", model: "Claude Fable 5.1" },
    ]);
  });

  it("adds no line when this visit flagged no price change", () => {
    expect(eventsFromVisit("openai", "changed", [], [])).toEqual([]);
    expect(siteAlertLines(eventsFromVisit("openai", "changed", [], []))).toBe("");
  });
});

describe("priceAlertEvents", () => {
  it("builds a price line only when a price was published", () => {
    expect(priceAlertEvents({ published: false, lab: "anthropic", model: "claude-fable-5-1" })).toEqual(
      [],
    );
    expect(siteAlertLines(priceAlertEvents({ published: false, lab: "anthropic", model: "x" }))).toBe(
      "",
    );
    expect(priceAlertEvents({ published: true, lab: "google", model: "gemini-2.5-pro" })).toEqual([
      { kind: "price_published", lab: "google", model: "gemini-2.5-pro" },
    ]);
  });
});