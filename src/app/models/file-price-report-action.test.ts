import { beforeEach, describe, expect, it, vi } from "vitest";
import { filePriceReportAction } from "@/app/models/file-price-report-action";

const { refresh, filePriceReport, readSignedInAccountId } = vi.hoisted(() => ({
  refresh: vi.fn(),
  filePriceReport: vi.fn(async () => ({ id: 1 })),
  readSignedInAccountId: vi.fn(async () => "google:123" as string | null),
}));

vi.mock("next/cache", () => ({ refresh }));
vi.mock("@/server/auth/signed-in-account", () => ({ readSignedInAccountId }));
vi.mock("@/server/db/app-db", () => ({ getAppDb: () => ({}) }));
vi.mock("@/server/db/repositories/price-reports", () => ({ filePriceReport }));

describe("filePriceReportAction", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    readSignedInAccountId.mockResolvedValue("google:123");
  });

  it("stores one note built from the dialog fields", async () => {
    const data = claimData();

    await expect(filePriceReportAction(null, data)).resolves.toEqual({ ok: true });

    expect(filePriceReport).toHaveBeenCalledWith(
      {},
      expect.objectContaining({
        labSlug: "anthropic",
        modelSlug: "claude-fable",
        priceVersionId: 4,
        requestedBy: "google:123",
        note: [
          "Components: Input, Output",
          "Source: https://example.com/pricing",
          "Details: The page says $3.",
        ].join("\n"),
      }),
    );
    expect(refresh).toHaveBeenCalledTimes(1);
  });

  it("does not store a bad link or a blank claim", async () => {
    const badLink = claimData();
    badLink.set("sourceUrl", "notaurl");
    await expect(filePriceReportAction(null, badLink)).resolves.toEqual({
      ok: false,
      message: "That link must start with http:// or https://.",
      field: "sourceUrl",
    });

    const blank = claimData();
    blank.delete("components");
    blank.set("details", "  ");
    blank.set("sourceUrl", "");
    await expect(filePriceReportAction(null, blank)).resolves.toMatchObject({
      ok: false,
      field: "components",
    });
    expect(filePriceReport).not.toHaveBeenCalled();
  });

  it("asks a guest to sign in and writes nothing", async () => {
    readSignedInAccountId.mockResolvedValue(null);

    await expect(filePriceReportAction(null, claimData())).resolves.toEqual({
      ok: false,
      message: "Sign in to report a wrong price.",
      field: null,
    });
    expect(filePriceReport).not.toHaveBeenCalled();
  });
});

function claimData(): FormData {
  const data = new FormData();
  data.set("labSlug", "anthropic");
  data.set("modelSlug", "claude-fable");
  data.set("priceVersionId", "4");
  data.append("components", "Input");
  data.append("components", "Output");
  data.set("sourceUrl", "https://example.com/pricing");
  data.set("details", "The page says $3.");
  return data;
}
