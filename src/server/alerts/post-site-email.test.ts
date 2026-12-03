import { afterEach, describe, expect, it, vi } from "vitest";
import { postSiteEmail } from "@/server/alerts/post-site-email";
import { RESEND_EMAILS_URL } from "@/server/alerts/resend-post";
import type { FetchLike } from "@/server/sources/provider-source";

const KEY = "re_test_key_secret";
const FROM = "PriceTrail <alerts@example.com>";
const INBOX = "inbox@example.com";
const EVENT = { kind: "parser_suspect" as const, lab: "anthropic" };

const ENV = {
  RESEND_API_KEY: KEY,
  SITE_ALERT_FROM: FROM,
  SITE_ALERT_INBOX: INBOX,
};

describe("postSiteEmail", () => {
  afterEach(() => {
    vi.restoreAllMocks();
  });

  it("does not call fetch when a setting is missing, blank, or there is nothing to say", async () => {
    const fetchImpl = vi.fn<FetchLike>();

    await postSiteEmail({ events: [EVENT], env: {}, fetchImpl });
    await postSiteEmail({ events: [EVENT], env: { ...ENV, RESEND_API_KEY: "   " }, fetchImpl });
    await postSiteEmail({ events: [EVENT], env: { ...ENV, SITE_ALERT_FROM: "" }, fetchImpl });
    await postSiteEmail({ events: [EVENT], env: { ...ENV, SITE_ALERT_INBOX: "  " }, fetchImpl });
    await postSiteEmail({ events: [], env: ENV, fetchImpl });

    expect(fetchImpl).not.toHaveBeenCalled();
  });

  it("skips a broken address and does not log it", async () => {
    const errorSpy = vi.spyOn(console, "error").mockImplementation(() => {});
    const fetchImpl = vi.fn<FetchLike>();

    await postSiteEmail({
      events: [EVENT],
      env: { ...ENV, SITE_ALERT_INBOX: "not an email" },
      fetchImpl,
    });
    await postSiteEmail({
      events: [EVENT],
      env: { ...ENV, SITE_ALERT_FROM: "PriceTrail <alerts@example.com>\nsecret-from" },
      fetchImpl,
    });

    expect(fetchImpl).not.toHaveBeenCalled();
    expect(errorSpy).toHaveBeenCalledTimes(2);
    const logged = errorSpy.mock.calls.map((call) => String(call[0])).join("\n");
    expect(logged).toContain("Email settings were ignored");
    expect(logged).not.toContain("not an email");
    expect(logged).not.toContain("secret-from");
    expect(logged).not.toContain(KEY);
  });

  it("posts one JSON body whose text is the alert lines", async () => {
    const errorSpy = vi.spyOn(console, "error").mockImplementation(() => {});
    const fetchImpl = vi.fn<FetchLike>(async () => new Response("ok", { status: 200 }));

    await postSiteEmail({
      events: [
        { kind: "new_model", lab: "anthropic", model: "Claude Example" },
        { kind: "price_published", lab: "openai", model: "gpt-6-sol" },
      ],
      env: { ...ENV, SITE_ALERT_FROM: `  ${FROM}  ` },
      fetchImpl,
    });

    expect(errorSpy).not.toHaveBeenCalled();
    expect(fetchImpl).toHaveBeenCalledOnce();
    const [url, init] = fetchImpl.mock.calls[0] ?? [];
    expect(url).toBe(RESEND_EMAILS_URL);
    expect(init?.method).toBe("POST");
    expect(init?.redirect).toBe("manual");
    const headers = new Headers(init?.headers);
    expect(headers.get("content-type")).toBe("application/json");
    expect(headers.get("authorization")).toBe(`Bearer ${KEY}`);
    expect(JSON.parse(String(init?.body))).toEqual({
      from: FROM,
      to: [INBOX],
      subject: "PriceTrail",
      text: [
        "Anthropic: Claude Example is an untracked model waiting for review.",
        "OpenAI: gpt-6-sol has a new published price.",
      ].join("\n"),
    });
  });

  it("logs a failed post without throwing or printing the key", async () => {
    const errorSpy = vi.spyOn(console, "error").mockImplementation(() => {});
    const fetchImpl = vi.fn<FetchLike>(async () => new Response("nope", { status: 500 }));

    await expect(postSiteEmail({ events: [EVENT], env: ENV, fetchImpl })).resolves.toBeUndefined();

    expect(String(errorSpy.mock.calls[0]?.[0])).toContain("500");
    expect(String(errorSpy.mock.calls[0]?.[0])).not.toContain(KEY);
    expect(String(errorSpy.mock.calls[0]?.[0])).not.toContain(INBOX);
  });

  it("logs a thrown fetch without throwing or printing the key", async () => {
    const errorSpy = vi.spyOn(console, "error").mockImplementation(() => {});
    const fetchImpl = vi.fn<FetchLike>(async () => {
      throw new Error(`connect failed for ${KEY} to ${INBOX}`);
    });

    await expect(postSiteEmail({ events: [EVENT], env: ENV, fetchImpl })).resolves.toBeUndefined();

    const logged = String(errorSpy.mock.calls[0]?.[0]);
    expect(logged).toContain("Email post failed");
    expect(logged).not.toContain(KEY);
    expect(logged).not.toContain(INBOX);
  });
});
