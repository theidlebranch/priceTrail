import { describe, expect, it } from "vitest";
import {
  authSessionCookiePresent,
  paintCookieSyncAction,
  signedInPaintCookiePresent,
  SIGNED_IN_PAINT_COOKIE_NAME,
} from "@/core/auth/signed-in-paint-cookie";

describe("authSessionCookiePresent", () => {
  it("is true for the Auth.js session cookie and the secure form", () => {
    expect(authSessionCookiePresent("authjs.session-token=abc")).toBe(true);
    expect(authSessionCookiePresent("__Secure-authjs.session-token=abc")).toBe(true);
    expect(authSessionCookiePresent("authjs.session-token.0=chunk")).toBe(true);
  });

  it("is false when that cookie name is missing", () => {
    expect(authSessionCookiePresent(`${SIGNED_IN_PAINT_COOKIE_NAME}=1`)).toBe(false);
    expect(authSessionCookiePresent("")).toBe(false);
  });
});

describe("signedInPaintCookiePresent", () => {
  it("is true when the paint cookie has the expected value", () => {
    expect(signedInPaintCookiePresent(`${SIGNED_IN_PAINT_COOKIE_NAME}=1`)).toBe(true);
    expect(
      signedInPaintCookiePresent(`theme=light; ${SIGNED_IN_PAINT_COOKIE_NAME}=1; other=x`),
    ).toBe(true);
  });

  it("is false when the paint cookie is missing or wrong", () => {
    expect(signedInPaintCookiePresent("theme=light")).toBe(false);
    expect(signedInPaintCookiePresent(`${SIGNED_IN_PAINT_COOKIE_NAME}=0`)).toBe(false);
  });
});

describe("paintCookieSyncAction", () => {
  it("sets the paint cookie when only the session cookie is present", () => {
    expect(paintCookieSyncAction("authjs.session-token=abc")).toBe("set");
    expect(paintCookieSyncAction("__Secure-authjs.session-token=abc")).toBe("set");
    expect(paintCookieSyncAction("authjs.session-token.0=chunk")).toBe("set");
  });

  it("clears the paint cookie when the session cookie is gone", () => {
    expect(paintCookieSyncAction(`${SIGNED_IN_PAINT_COOKIE_NAME}=1`)).toBe("clear");
  });

  it("keeps cookies when both are present or both are absent", () => {
    expect(
      paintCookieSyncAction(`authjs.session-token=a; ${SIGNED_IN_PAINT_COOKIE_NAME}=1`),
    ).toBe("keep");
    expect(paintCookieSyncAction("theme=light")).toBe("keep");
  });
});