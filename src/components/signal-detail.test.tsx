import { cleanup, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it } from "vitest";
import { toSignalDetailShell } from "@/app/review/signal-health";
import { OPENROUTER_COPY, toSignalHistory, toSignalsView } from "@/app/review/signals-view";
import { SignalDetail } from "@/components/signal-detail";
import type { SourceHealthStats } from "@/server/db/repositories/source-health";
import { OPENROUTER_MODELS_URL } from "@/server/sources/openrouter-signal";
import type { LiteLLMSignalPage, WitnessReadRow } from "@/server/db/repositories/litellm-signals";

const rejectAction = async () => null;

afterEach(() => {
  cleanup();
});
const READ = new Date("2026-11-13T16:30:00.000Z");

describe("SignalDetail", () => {
  it("keeps Approve and Reject on a new name, and a failed run in the history", () => {
    const findings = toSignalsView(page(), OPENROUTER_COPY);
    const history = toSignalHistory(
      [
        read({
          id: 9,
          outcome: "fetch_error",
          note: "download failed",
          agreedCount: null,
          notComparedCount: null,
        }),
      ],
      8,
      null,
      1,
      READ,
    );
    const shell = toSignalDetailShell(
      { id: 8, url: OPENROUTER_MODELS_URL, type: "witness", active: true },
      stats(),
      [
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
      READ,
      {
        disagreements: 0,
        untrackedModels: 1,
        retirements: 0,
        missing: 0,
        latestRead: READ,
      },
    );
    render(<SignalDetail shell={shell} findings={findings} history={history} action={rejectAction} />);

    expect(screen.getByRole("link", { name: "Signals" }).getAttribute("href")).toBe("/review/signals?tab=witnesses");
    expect(screen.getByRole("heading", { level: 1, name: "OpenRouter" })).toBeTruthy();
    expect(screen.getByRole("button", { name: "Approve" }).getAttribute("value")).toBe("approve");
    expect(screen.getByRole("button", { name: "Reject" }).getAttribute("value")).toBe("reject");
    expect(screen.getAllByRole("heading", { level: 2, name: "Untracked models" }).length).toBeGreaterThanOrEqual(1);
    expect(screen.getByRole("heading", { level: 2, name: "Last 24 reads" })).toBeTruthy();
    expect(screen.getByRole("heading", { level: 2, name: "History" })).toBeTruthy();
    expect(screen.queryByText(/It cannot publish a price/)).toBeNull();
    expect(screen.getByText("Could not download")).toBeTruthy();
    expect(screen.getByText("download failed")).toBeTruthy();
    expect(screen.queryByText(/wayback/i)).toBeNull();
  });
});

function page(): LiteLLMSignalPage {
  return {
    latest: { outcome: "ok", fetchedAt: READ, note: "" },
    successful: {
      fetchedAt: READ,
      agreedCount: 0,
      notComparedCount: 0,
      isBaseline: false,
      seenCount: 3,
    },
    disagreements: [],
    candidates: [
      {
        id: 4,
        labName: "Anthropic",
        rawSlug: "claude-new",
        rawName: "claude-new",
        firstSeenAt: READ,
        kind: "untracked_model",
        hint: null,
      },
    ],
    signals: [],
  };
}

function stats(): SourceHealthStats {
  return {
    checkCount: 1,
    okCount: 1,
    firstCheckId: 1,
    firstCheckAt: READ,
    pendingCount: 0,
    archivedCount: 0,
    failedCount: 0,
    latestChangeAt: null,
    latestChangeObservationId: null,
  };
}

function read(overrides: Partial<WitnessReadRow>): WitnessReadRow {
  return {
    id: 4,
    fetchedAt: READ,
    outcome: "ok",
    note: "",
    agreedCount: 1,
    notComparedCount: 0,
    ...overrides,
  };
}
