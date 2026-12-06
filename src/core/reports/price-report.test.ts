import { describe, expect, it } from "vitest";
import {
  claimNoteFromFields,
  priceReportChoices,
  PriceReportRefusal,
  priceReportFileField,
  priceReportFileMessage,
} from "@/core/reports/price-report";

const FILLED = {
  components: ["Input", "Output"],
  sourceUrl: "https://example.com/pricing",
  details: "The page says $3.",
};

describe("claimNoteFromFields", () => {
  it("keeps the filled lines in a fixed order", () => {
    expect(claimNoteFromFields(FILLED)).toBe(
      [
        "Components: Input, Output",
        "Source: https://example.com/pricing",
        "Details: The page says $3.",
      ].join("\n"),
    );
  });

  it("leaves out a blank link and details", () => {
    expect(
      claimNoteFromFields({
        components: [" Cache read ", "Cache read"],
        sourceUrl: "",
        details: "   ",
      }),
    ).toBe("Components: Cache read");
  });

  it("keeps details alone when no price is selected", () => {
    expect(
      claimNoteFromFields({
        components: [],
        sourceUrl: "",
        details: "  Not sure which row. ",
      }),
    ).toBe("Details: Not sure which row.");
  });

  it("refuses a blank claim", () => {
    expect(() =>
      claimNoteFromFields({
        components: ["  "],
        sourceUrl: "",
        details: " ",
      }),
    ).toThrow(new PriceReportRefusal("claim note is empty"));
  });

  it("refuses a link that is not http or https", () => {
    expect(() => claimNoteFromFields({ ...FILLED, sourceUrl: "notaurl" })).toThrow(
      /source link/,
    );
    expect(() =>
      claimNoteFromFields({ ...FILLED, sourceUrl: "javascript:alert(1)" }),
    ).toThrow(/source link/);
  });

  it("refuses details past 500 characters and a label with a line break", () => {
    expect(() => claimNoteFromFields({ ...FILLED, details: "x".repeat(501) })).toThrow(
      /details are too long/,
    );
    expect(() => claimNoteFromFields({ ...FILLED, components: ["Input\nOutput"] })).toThrow(
      /component label/,
    );
  });
});

describe("priceReportChoices", () => {
  it("keeps a condition on the label and does not repeat a row", () => {
    expect(
      priceReportChoices([
        { dimensionLabel: "Input", conditionLabel: "" },
        { dimensionLabel: "Input", conditionLabel: "≤ 272,000 tokens" },
        { dimensionLabel: "Input", conditionLabel: "≤ 272,000 tokens" },
        { dimensionLabel: "Output", conditionLabel: " " },
      ]),
    ).toEqual(["Input", "Input · ≤ 272,000 tokens", "Output", "Other / not sure"]);
  });
});

describe("price report refusal copy", () => {
  it("points a bad link at the source field and a limit at the footer", () => {
    expect(priceReportFileField("source link is not an http url")).toBe("sourceUrl");
    expect(priceReportFileField("too many reports")).toBeNull();
    expect(priceReportFileMessage("too many reports")).toMatch(/this hour/);
    expect(priceReportFileMessage("claim note is empty")).toMatch(/Pick a price/);
  });
});
