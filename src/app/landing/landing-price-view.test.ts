import { describe, expect, it } from "vitest";
import { toLandingPriceView } from "@/app/landing/landing-price-view";
import type { LandingPriceRead } from "@/server/db/repositories/landing-price";
import type { ModelDetailRead } from "@/server/db/repositories/model-detail";

const SOURCE = "https://platform.claude.com/docs/en/about-claude/pricing.md";
const AS_OF = new Date("2026-11-05T12:00:00.000Z");

function landingRead(overrides: Partial<LandingPriceRead> = {}): LandingPriceRead {
  return {
    labSlug: "anthropic",
    modelSlug: "claude-fable-5-1",
    detail: detail(),
    meta: {
      spotlightKind: "no_change_yet",
      spotlightVersionId: 1,
      spotlightFirstSeenAt: new Date("2026-10-18T23:30:00.000Z"),
      previousLastSeenAt: null,
      sourceUrl: SOURCE,
      lastCheckedAt: new Date("2026-11-05T10:00:00.000Z"),
      evidence: {
        fetchedAt: new Date("2026-10-18T23:30:00.000Z"),
        archiveUrl: "https://web.archive.org/web/20261018233000/" + SOURCE,
        rawContentHash: "abc123",
      },
    },
    ...overrides,
  };
}

function detail(overrides: Partial<ModelDetailRead> = {}): ModelDetailRead {
  const open = version();
  return {
    labName: "Anthropic",
    modelName: "Claude Fable 5.1",
    retiredAt: null,
    tokenLimit: null,
    offerings: [
      {
        openVersions: [open],
        historyVersions: [{ ...open, lastSeenAt: null }],
        officialSourceUrls: [SOURCE],
        reviewStatuses: ["confirmed"],
      },
    ],
    ...overrides,
  };
}

function version(): ModelDetailRead["offerings"][number]["openVersions"][number] {
  return {
    firstSeenAt: new Date("2026-10-18T23:30:00.000Z"),
    announcedOn: null,
    archiveUrl: null,
    archiveStatus: null,
    components: [
      { dimension: "output", unit: "usd_per_1m_tokens", amount: "50", condition: {} },
      { dimension: "input", unit: "usd_per_1m_tokens", amount: "10", condition: {} },
      { dimension: "cache_read", unit: "usd_per_1m_tokens", amount: "0.25", condition: {} },
    ],
  };
}

describe("toLandingPriceView", () => {
  it("returns empty when nothing is published", () => {
    expect(toLandingPriceView(null, AS_OF)).toEqual({
      kind: "empty",
      emptyText: "No prices are published yet.",
    });
  });

  it("builds hero tiles and a chart for one open price", () => {
    const view = toLandingPriceView(landingRead(), AS_OF);
    expect(view.kind).toBe("ready");
    if (view.kind !== "ready") {
      return;
    }
    expect(view.modelHref).toBe("/models/anthropic/claude-fable-5-1");
    expect(view.tiles.map((tile) => tile.label)).toEqual(["Input", "Cache read", "Output"]);
    expect(view.inputSeries).toHaveLength(1);
    expect(view.spotlightKind).toBe("no_change_yet");
    expect(view.intervalNote).toContain("No price change is published yet");
    expect(view.lastCheckedLine).toBe("Last checked: 2h ago");
    expect(view.rawContentHash).toBe("abc123");
  });

  it("uses a change interval when the spotlight is a price change", () => {
    const earlier = version();
    const later = {
      ...version(),
      firstSeenAt: new Date("2026-11-01T12:00:00.000Z"),
      components: [
        { dimension: "output", unit: "usd_per_1m_tokens", amount: "50", condition: {} },
        { dimension: "input", unit: "usd_per_1m_tokens", amount: "12", condition: {} },
        { dimension: "cache_read", unit: "usd_per_1m_tokens", amount: "0.25", condition: {} },
      ],
    };
    const view = toLandingPriceView(
      landingRead({
        meta: {
          spotlightKind: "change",
          spotlightVersionId: 2,
          spotlightFirstSeenAt: later.firstSeenAt,
          previousLastSeenAt: new Date("2026-10-31T18:00:00.000Z"),
          sourceUrl: SOURCE,
          lastCheckedAt: null,
          evidence: null,
        },
        detail: detail({
          offerings: [
            {
              openVersions: [later],
              historyVersions: [
                { ...earlier, lastSeenAt: new Date("2026-10-31T18:00:00.000Z") },
                { ...later, lastSeenAt: null },
              ],
              officialSourceUrls: [SOURCE],
              reviewStatuses: ["confirmed"],
            },
          ],
        }),
      }),
      AS_OF,
    );
    expect(view.kind).toBe("ready");
    if (view.kind !== "ready") {
      return;
    }
    expect(view.spotlightKind).toBe("change");
    expect(view.intervalNote).toContain("2026-10-31");
    expect(view.intervalNote).toContain("2026-11-01");
    expect(view.fetchedAtText).toBeNull();
    expect(view.hashMissingText).toContain("No content hash");
    expect(view.lastCheckedLine).toBe("This page has not been checked yet.");
  });
});