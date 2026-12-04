import { describe, expect, it } from "vitest";
import { SIGNED_IN_PAINT_COOKIE_NAME } from "@/core/auth/signed-in-paint-cookie";
import { SESSION_MARK_ATTR, sessionCookiePresent, sessionInitScript } from "@/components/session-mark";

describe("sessionCookiePresent", () => {
  it("is true when the paint cookie is set", () => {
    expect(sessionCookiePresent(`${SIGNED_IN_PAINT_COOKIE_NAME}=1`)).toBe(true);
  });

  it("is false when the paint cookie is missing", () => {
    expect(sessionCookiePresent("authjs.session-token=abc")).toBe(false);
    expect(sessionCookiePresent("")).toBe(false);
  });
});

describe("sessionInitScript", () => {
  it("embeds the session mark attribute and the paint cookie name", () => {
    expect(sessionInitScript).toContain(SESSION_MARK_ATTR);
    expect(sessionInitScript).toContain(SIGNED_IN_PAINT_COOKIE_NAME);
    expect(sessionInitScript).not.toContain("authjs.session-token");
  });
});