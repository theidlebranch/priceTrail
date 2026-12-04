/**
 * Paint cookie for signed-in chrome before the Auth.js session is read.
 *
 * The session cookie is httpOnly. A short script in the layout may read
 * price-trail-signed-in instead. The proxy keeps it in sync with whether
 * the session cookie is on the request. The value is only "1". It is not
 * an access check.
 */

export const SIGNED_IN_PAINT_COOKIE_NAME = "price-trail-signed-in";
export const SIGNED_IN_PAINT_COOKIE_VALUE = "1";

const AUTH_SESSION_COOKIE_PATTERN = /authjs\.session-token/;

export type PaintCookieAction = "set" | "clear" | "keep";

/** Auth.js session cookie on a Cookie header or document.cookie string. */
export function authSessionCookiePresent(cookie: string): boolean {
  return AUTH_SESSION_COOKIE_PATTERN.test(cookie);
}

/** Paint cookie with the expected value. */
export function signedInPaintCookiePresent(cookie: string): boolean {
  return cookieHasPair(
    cookie,
    SIGNED_IN_PAINT_COOKIE_NAME,
    SIGNED_IN_PAINT_COOKIE_VALUE,
  );
}

export function paintCookieSyncAction(cookieHeader: string): PaintCookieAction {
  const hasSession = authSessionCookiePresent(cookieHeader);
  const hasPaint = signedInPaintCookiePresent(cookieHeader);
  if (hasSession && !hasPaint) {
    return "set";
  }
  if (!hasSession && hasPaint) {
    return "clear";
  }
  return "keep";
}

function cookieHasPair(cookie: string, name: string, value: string): boolean {
  const escapedName = name.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
  const escapedValue = value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
  const pattern = new RegExp(`(?:^|;\\s*)${escapedName}=${escapedValue}(?:;|$)`);
  return pattern.test(cookie);
}