import { describe, expect, it } from "vitest";
import type { TrackedWitnessModel } from "@/core/witness/compare-litellm";
import {
  officialModelListVerdict,
  planWitnessUntrackedSettlements,
  witnessUntrackedBelongsInInbox,
} from "@/core/witness/witness-untracked-eligibility";

function tracked(slug: string, lab: "openai" | "google" = "openai"): TrackedWitnessModel {
  return {
    modelId: 1,
    labSlug: lab,
    modelSlug: slug,
    aliases: [],
    offeringId: null,
    openComponents: [],
  };
}

describe("witness untracked eligibility", () => {
  it("defers the official list check when that lab has no list yet", () => {
    expect(officialModelListVerdict("openai", "brand-new", {})).toBe("defer");
    expect(
      witnessUntrackedBelongsInInbox("openai", "brand-new", [], {}),
    ).toBe(true);
  });

  it("rejects a slug OpenRouter named that OpenAI does not list", () => {
    const official = { openai: new Set(["gpt-6.2-astra", "gpt-5-pro"]) };
    expect(officialModelListVerdict("openai", "gpt-6.2-astra-pro", official)).toBe(false);
    expect(
      witnessUntrackedBelongsInInbox("openai", "gpt-6.2-astra-pro", [], official),
    ).toBe(false);
  });

  it("still allows gpt-5-pro when the official list includes it and the catalog does not", () => {
    const official = { openai: new Set(["gpt-5-pro"]) };
    expect(witnessUntrackedBelongsInInbox("openai", "gpt-5-pro", [], official)).toBe(true);
  });

  it("settles a card when the catalog already tracks the slug", () => {
    const settlement = planWitnessUntrackedSettlements(
      [{ id: 9, labSlug: "openai", rawSlug: "gpt-6.2-sol" }],
      [tracked("gpt-6.2-sol")],
      { openai: new Set(["gpt-6.2-sol"]) },
    );
    expect(settlement).toEqual({
      alreadyTracked: [{ reviewItemId: 9, modelId: 1 }],
      notOnModelList: [],
    });
  });
});