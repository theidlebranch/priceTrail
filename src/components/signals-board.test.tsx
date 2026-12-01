import { cleanup, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it } from "vitest";
import { toSignalsBoardView, type SignalsBoardView } from "@/app/review/signal-health";
import { toSignalsView } from "@/app/review/signals-view";
import { SignalsBoard } from "@/components/signals-board";
import { SignalsSourcesBoard } from "@/components/signals-sources-board";
import type { SourceHealthRow } from "@/server/db/repositories/source-health";
import { LITELLM_COST_MAP_URL } from "@/server/sources/litellm-signal";
import { OPENROUTER_MODELS_URL } from "@/server/sources/openrouter-signal";
import { OPENAI_MODELS_URL } from "@/server/sources/official-model-list";
import type { SignalJobRow } from "@/server/db/repositories/litellm-signals";
import type { LiteLLMSignalPage } from "@/server/db/repositories/litellm-signals";

const rejectAction = async () => null;
const NOW = new Date("2026-11-13T16:30:00.000Z");
const READ = new Date("2026-11-13T16:30:00.000Z");

afterEach(() => {
  cleanup();
});

describe("SignalsBoard", () => {
  it("shows the unread sentence before any read", () => {
    const page: LiteLLMSignalPage = {
      latest: null,
      successful: null,
      disagreements: [],
      candidates: [],
      signals: [],
    };
    render(<SignalsBoard view={toSignalsView(page)} action={rejectAction} />);
    expect(screen.getByRole("heading", { level: 2, name: "LiteLLM" })).toBeTruthy();
    expect(screen.getByText("LiteLLM has not been read yet.")).toBeTruthy();
    expect(screen.getByText(/It cannot publish a price/)).toBeTruthy();
  });

  it("shows a disagreement amount without shortening it", () => {
    const page: LiteLLMSignalPage = {
      latest: { outcome: "ok", fetchedAt: READ, note: "" },
      successful: {
        fetchedAt: READ,
        agreedCount: 1,
        notComparedCount: 0,
        isBaseline: true,
        seenCount: 8,
      },
      disagreements: [
        {
          labName: "Anthropic",
          modelName: "Claude Fable 5.1",
          dimension: "input",
          ourValue: "0.10",
          witnessValue: "0.20",
          detectedAt: READ,
        },
      ],
      candidates: [],
      signals: [],
    };
    render(<SignalsBoard view={toSignalsView(page)} action={rejectAction} />);
    expect(screen.queryByRole("heading", { name: "Latest read" })).toBeNull();
    expect(screen.getByRole("heading", { level: 3, name: "Disagreements" })).toBeTruthy();
    expect(screen.getByText("Read held")).toBeTruthy();
    expect(screen.getByText(/ours \$0\.10, witness \$0\.20/)).toBeTruthy();
  });
});

describe("SignalsSourcesBoard", () => {
  it("links a stored witness and shows model list tab", () => {
    const witnessRow: SourceHealthRow = {
      id: 8,
      url: OPENROUTER_MODELS_URL,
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
    };
    const jobs: SignalJobRow[] = [
      {
        url: LITELLM_COST_MAP_URL,
        sourceId: null,
        latest: null,
        hasSuccessfulRead: false,
        disagreementCount: null,
        newNameCount: null,
        retirementCount: null,
        missingCount: null,
      },
      {
        url: OPENROUTER_MODELS_URL,
        sourceId: 8,
        latest: {
          outcome: "fetch_error",
          fetchedAt: READ,
          note: "OpenRouter fetch failed",
        },
        hasSuccessfulRead: true,
        disagreementCount: 1,
        newNameCount: 2,
        retirementCount: 0,
        missingCount: 0,
      },
      {
        url: OPENAI_MODELS_URL,
        sourceId: 5,
        latest: null,
        hasSuccessfulRead: false,
        disagreementCount: null,
        newNameCount: null,
        retirementCount: null,
        missingCount: null,
      },
    ];
    const view: SignalsBoardView = toSignalsBoardView([witnessRow], jobs, "witnesses", "all", NOW);
    render(<SignalsSourcesBoard view={view} />);

    const tab = screen.getByRole("link", { name: "Model lists" });
    const card = screen.getByRole("heading", { name: "Sources" });
    expect(tab.compareDocumentPosition(card) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
    expect(screen.getByRole("link", { name: /OpenRouter/ }).getAttribute("href")).toBe("/review/signals/8");
    expect(screen.getByRole("link", { name: "Model lists" }).getAttribute("href")).toBe("/review/signals");
    expect(screen.getByText(/1 disagreement · 2 untracked models/)).toBeTruthy();
  });
});