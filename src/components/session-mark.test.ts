import { describe, expect, it } from "vitest";
import { SESSION_MARK_ATTR, sessionCookiePresent, sessionInitScript } from "@/components/session-mark";

describe("sessionCookiePresent", () => {
  it("is true for the Auth.js session cookie and the secure form", () => {
    expect(sessionCookiePresent("authjs.session-token=abc")).toBe(true);
    expect(sessionCookiePresent("__Secure-authjs.session-token=abc")).toBe(true);
    expect(sessionCookiePresent("authjs.session-token.0=chunk")).toBe(true);
  });

  it("is false when that cookie name is missing", () => {
    expect(sessionCookiePresent("theme=light")).toBe(false);
    expect(sessionCookiePresent("")).toBe(false);
  });
});

describe("sessionInitScript", () => {
  it("embeds the session mark attribute name", () => {
    expect(sessionInitScript).toContain(SESSION_MARK_ATTR);
    expect(sessionInitScript).toContain("authjs\\.session-token");
  });
});
