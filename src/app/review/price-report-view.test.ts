import { describe, expect, it } from "vitest";
import { priceReportCountLabel, toPriceReportEntries } from "@/app/review/price-report-view";

const WHEN = new Date("2026-12-04T15:04:00.000Z");
const FIRST_SEEN = new Date("2026-10-18T23:30:00.000Z");

describe("toPriceReportEntries", () => {
  it("names the open price and says an accepted report did not change it", () => {
    const [entry] = toPriceReportEntries([
      {
        id: 4,
        labName: "Anthropic",
        modelName: "Claude Fable 5.1",
        firstSeenAt: FIRST_SEEN,
        announcedOn: null,
        note: "Input looks high.",
        requestedBy: "google:123",
        requestedAt: WHEN,
        status: "accepted",
        reviewNote: "We will check the page.",
      },
    ]);

    expect(entry).toMatchObject({
      labName: "Anthropic",
      modelName: "Claude Fable 5.1",
      dateLine: "Changed on or before 2026-10-18.",
      note: "Input looks high.",
      statusLabel: "Accepted. The published price was not changed.",
      reviewNote: "We will check the page.",
    });
    expect(entry?.requestedAtText.endsWith("UTC")).toBe(true);
  });

  it("throws when the claim note is blank", () => {
    expect(() =>
      toPriceReportEntries([
        {
          id: 4,
          labName: "Anthropic",
          modelName: "Claude Fable 5.1",
          firstSeenAt: FIRST_SEEN,
          announcedOn: null,
          note: "  ",
          requestedBy: "google:123",
          requestedAt: WHEN,
          status: "pending",
          reviewNote: null,
        },
      ]),
    ).toThrow(/claim note is empty/);
  });
});

describe("priceReportCountLabel", () => {
  it("uses the singular when one report is waiting", () => {
    expect(priceReportCountLabel(1)).toBe("1 waiting");
    expect(priceReportCountLabel(0)).toBe("0 waiting");
  });
});
