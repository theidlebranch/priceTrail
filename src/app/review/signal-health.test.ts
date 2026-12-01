import { describe, expect, it } from "vitest";
import { parseSignalTab, signalTabUrls, toSignalsBoardView } from "@/app/review/signal-health";
import type { SourceHealthRow } from "@/server/db/repositories/source-health";
import { OPENAI_MODELS_URL } from "@/server/sources/official-model-list";
import { LITELLM_COST_MAP_URL } from "@/server/sources/litellm-signal";
import type { SignalJobRow } from "@/server/db/repositories/litellm-signals";

const NOW = new Date("2026-11-07T17:00:00.000Z");
const READ = new Date("2026-11-07T12:00:00.000Z");

function healthRow(overrides: Partial<SourceHealthRow> = {}): SourceHealthRow {
  return {
    id: 2,
    url: LITELLM_COST_MAP_URL,
    type: "witness",
    active: true,
    lastCheckedAt: READ,
    checks: [
      {
        id: 1,
        fetchedAt: READ,
        httpStatus: null,
        outcome: "witness_ok",
        note: null,
        observationId: null,
        archiveStatus: null,
        archiveUrl: null,
      },
    ],
    latestSnapshot: null,
    latestChangeAt: null,
    ...overrides,
  };
}

function job(url: string, overrides: Partial<SignalJobRow> = {}): SignalJobRow {
  return {
    url,
    sourceId: 2,
    latest: { outcome: "ok", fetchedAt: READ, note: "" },
    hasSuccessfulRead: true,
    disagreementCount: 1,
    newNameCount: 0,
    retirementCount: 0,
    missingCount: 0,
    ...overrides,
  };
}

describe("signalTabUrls", () => {
  it("returns two witnesses and three model lists", () => {
    expect(signalTabUrls("witnesses")).toHaveLength(2);
    expect(signalTabUrls("lists")).toHaveLength(3);
  });
});

describe("parseSignalTab", () => {
  it("defaults to model lists", () => {
    expect(parseSignalTab(undefined)).toBe("lists");
    expect(parseSignalTab("lists")).toBe("lists");
  });

  it("opens witnesses", () => {
    expect(parseSignalTab("witnesses")).toBe("witnesses");
  });
});

describe("toSignalsBoardView", () => {
  it("keeps witnesses off model lists and links to the signal page", () => {
    const witness = healthRow();
    const list = healthRow({
      id: 5,
      url: OPENAI_MODELS_URL,
      type: "platform_api",
      checks: [{ ...healthRow().checks[0]!, id: 2 }],
    });
    const view = toSignalsBoardView(
      [witness, list],
      [job(LITELLM_COST_MAP_URL), job(OPENAI_MODELS_URL, { sourceId: 5, disagreementCount: 0 })],
      "witnesses",
      "all",
      NOW,
    );
    expect(view.entries).toHaveLength(1);
    expect(view.entries[0]).toMatchObject({
      href: "/review/signals/2",
      title: "LiteLLM",
      countsLine: "1 disagreement · 0 untracked models · 0 missing models",
    });
    expect(view.summary.successText).toBe("100%");
  });

  it("labels model list counts without disagreements", () => {
    const list = healthRow({
      id: 5,
      url: OPENAI_MODELS_URL,
      type: "platform_api",
    });
    const view = toSignalsBoardView(
      [list],
      [job(OPENAI_MODELS_URL, { sourceId: 5, newNameCount: 2, retirementCount: 1 })],
      "lists",
      "all",
      NOW,
    );
    expect(view.entries[0]?.countsLine).toBe("2 untracked models · 1 retirement");
  });
});