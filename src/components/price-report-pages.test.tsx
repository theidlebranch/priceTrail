import { cleanup, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it } from "vitest";
import { PriceReportList, type DecidePriceReportState } from "@/components/price-report-list";

afterEach(() => {
  cleanup();
});

describe("PriceReportList", () => {
  it("says the queue is empty", () => {
    render(<PriceReportList entries={[]} action={unusedDecision} />);

    expect(screen.getByRole("heading", { name: "Price reports" })).toBeTruthy();
    expect(screen.getByText("No Price reports are waiting.")).toBeTruthy();
    expect(screen.getByText("0 waiting")).toBeTruthy();
    expect(screen.getByText(/Accepting one does not change the price/)).toBeTruthy();
  });

  it("offers accept and decline on a waiting claim", () => {
    render(
      <PriceReportList
        entries={[
          {
            id: 8,
            labName: "Anthropic",
            modelName: "Claude Fable 5.1",
            dateLine: "Changed on or before 2026-10-18.",
            note: "Components: Input\nDetails: Input looks high.",
            requestedBy: "google:123",
            requestedAtText: "Dec 4 · 15:04 UTC",
            statusLabel: "Waiting for a reviewer.",
            reviewNote: null,
          },
        ]}
        action={unusedDecision}
      />,
    );

    expect(screen.getByText("1 waiting")).toBeTruthy();
    expect(screen.getByText("Anthropic / Claude Fable 5.1")).toBeTruthy();
    const note = screen.getByText(/Components: Input/);
    expect(note.textContent).toBe("Components: Input\nDetails: Input looks high.");
    expect(note.className).toContain("whitespace-pre-wrap");
    expect(screen.getByRole("button", { name: "Accept" })).toBeTruthy();
    expect(screen.getByRole("button", { name: "Decline" })).toBeTruthy();
    expect(screen.getByRole("textbox", { name: "Note for Claude Fable 5.1" })).toBeTruthy();
  });
});

function unusedDecision(): Promise<DecidePriceReportState> {
  return Promise.resolve(null);
}
