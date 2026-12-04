import { readFileSync } from "node:fs";
import { afterEach, describe, expect, it, vi } from "vitest";
import { postFollowEmails } from "@/server/alerts/post-follow-email";
import { RESEND_EMAILS_URL } from "@/server/alerts/resend-post";
import type { FetchLike } from "@/server/sources/provider-source";

const KEY = "re_follow_key_secret";
const FROM = "PriceTrail <alerts@example.com>";
const LINE = "Anthropic: claude-fable-5-1 has a new published price.";
const ENV = { RESEND_API_KEY: KEY, SITE_ALERT_FROM: FROM };

describe("postFollowEmails", () => {
  afterEach(() => {
    vi.restoreAllMocks();
  });

  it("sends one mail per account and skips a blank address", async () => {
    const fetchImpl = vi.fn<FetchLike>(async () => new Response("ok", { status: 200 }));

    await postFollowEmails({
      deliveries: [
        { accountId: "google:1", email: "  ", line: LINE },
        { accountId: "google:2", email: "one@example.com", line: LINE },
        { accountId: "google:3", email: "two@example.com", line: LINE },
      ],
      env: ENV,
      fetchImpl,
    });

    expect(fetchImpl).toHaveBeenCalledTimes(2);
    const bodies = fetchImpl.mock.calls.map((call) => JSON.parse(String(call[1]?.body)));
    expect(fetchImpl.mock.calls.every((call) => call[0] === RESEND_EMAILS_URL)).toBe(true);
    expect(bodies).toEqual([
      { from: FROM, to: ["one@example.com"], subject: "PriceTrail", text: LINE },
      { from: FROM, to: ["two@example.com"], subject: "PriceTrail", text: LINE },
    ]);
  });

  it("does not fetch when there is nobody to tell or the key is missing", async () => {
    const errorSpy = vi.spyOn(console, "error").mockImplementation(() => {});
    const fetchImpl = vi.fn<FetchLike>();

    await postFollowEmails({ deliveries: [], env: {}, fetchImpl });
    await postFollowEmails({
      deliveries: [{ accountId: "google:1", email: "one@example.com", line: LINE }],
      env: { SITE_ALERT_FROM: FROM },
      fetchImpl,
    });

    expect(fetchImpl).not.toHaveBeenCalled();
    expect(errorSpy.mock.calls.map((call) => String(call[0]))).toEqual(["RESEND_API_KEY is missing."]);
  });

  it("logs a thrown fetch without throwing or printing the key or the address", async () => {
    const errorSpy = vi.spyOn(console, "error").mockImplementation(() => {});
    const fetchImpl = vi.fn<FetchLike>(async (_url, init) => {
      const body = JSON.parse(String(init?.body)) as { to: string[] };
      throw new Error(`connect failed for ${KEY} to ${body.to[0]}`);
    });

    await expect(
      postFollowEmails({
        deliveries: [
          { accountId: "google:1", email: "one@example.com", line: LINE },
          { accountId: "google:2", email: "two@example.com", line: LINE },
        ],
        env: ENV,
        fetchImpl,
      }),
    ).resolves.toBeUndefined();

    expect(fetchImpl).toHaveBeenCalledTimes(2);
    const logged = errorSpy.mock.calls.map((call) => String(call[0])).join("\n");
    expect(logged).toContain("Email post failed");
    expect(logged).not.toContain(KEY);
    expect(logged).not.toContain("one@example.com");
    expect(logged).not.toContain("two@example.com");
  });

  it("posts follow email only after confirm or add and publish", () => {
    const visit = readFileSync("src/server/pipeline/scheduled-visit.ts", "utf8");
    const drain = readFileSync("src/server/pipeline/run-pending-triggers.ts", "utf8");
    const confirm = readFileSync("src/app/review/decide-review-action.ts", "utf8");
    const publish = readFileSync("src/app/review/publish-candidate-action.ts", "utf8");
    const reviewAlerts = readFileSync("src/app/review/published-price-alerts.ts", "utf8");
    expect(visit).not.toContain("postFollowEmails");
    expect(visit).not.toContain("emailsAfterPublish");
    expect(visit).not.toContain("published-price-alerts");
    expect(visit).toContain("postSiteEmail");
    expect(drain).not.toContain("postFollowEmails");
    expect(drain).not.toContain("emailsAfterPublish");
    expect(drain).not.toContain("published-price-alerts");
    expect(drain).toContain("postSiteEmail");
    expect(confirm).toContain("postReviewPriceAlerts");
    expect(confirm).toContain("alertsAfterPublishedPrice");
    expect(publish).toContain("postReviewPriceAlerts");
    expect(publish).toContain("alertsAfterPublishedPrice");
    expect(reviewAlerts).toContain("emailsAfterPublish");
    expect(reviewAlerts).toContain("postFollowEmails");
    expect(reviewAlerts).toContain("postSiteEmail");
  });
});
