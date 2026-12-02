import { describe, expect, it } from "vitest";
import { pickSpotlight } from "@/server/db/repositories/landing-price";

describe("pickSpotlight", () => {
  it("picks the newest price change across offerings", () => {
    const picked = pickSpotlight([
      {
        versionId: 1,
        offeringId: 10,
        firstSeenAt: new Date("2026-01-01T00:00:00.000Z"),
        lastSeenAt: new Date("2026-02-01T00:00:00.000Z"),
        labSlug: "anthropic",
        modelSlug: "a",
      },
      {
        versionId: 2,
        offeringId: 10,
        firstSeenAt: new Date("2026-03-01T00:00:00.000Z"),
        lastSeenAt: null,
        labSlug: "anthropic",
        modelSlug: "a",
      },
      {
        versionId: 3,
        offeringId: 20,
        firstSeenAt: new Date("2026-01-15T00:00:00.000Z"),
        lastSeenAt: null,
        labSlug: "openai",
        modelSlug: "b",
      },
      {
        versionId: 4,
        offeringId: 20,
        firstSeenAt: new Date("2026-04-01T00:00:00.000Z"),
        lastSeenAt: null,
        labSlug: "openai",
        modelSlug: "b",
      },
    ]);
    expect(picked).toEqual({
      labSlug: "openai",
      modelSlug: "b",
      versionId: 4,
      kind: "change",
      previousLastSeenAt: null,
    });
  });

  it("falls back to the newest open price when nothing changed yet", () => {
    const picked = pickSpotlight([
      {
        versionId: 1,
        offeringId: 10,
        firstSeenAt: new Date("2026-01-01T00:00:00.000Z"),
        lastSeenAt: null,
        labSlug: "anthropic",
        modelSlug: "a",
      },
      {
        versionId: 2,
        offeringId: 20,
        firstSeenAt: new Date("2026-02-01T00:00:00.000Z"),
        lastSeenAt: null,
        labSlug: "openai",
        modelSlug: "b",
      },
    ]);
    expect(picked).toEqual({
      labSlug: "openai",
      modelSlug: "b",
      versionId: 2,
      kind: "no_change_yet",
      previousLastSeenAt: null,
    });
  });

  it("returns null when nothing is published", () => {
    expect(pickSpotlight([])).toBeNull();
  });
});