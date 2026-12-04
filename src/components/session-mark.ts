/**
 * Before-paint mark for a signed-in Account.
 *
 * Auth.js stores the session in an httpOnly cookie, so a layout script
 * cannot read it. The proxy keeps price-trail-signed-in in sync with the
 * session cookie. This script only checks that paint cookie. It does not
 * read the allowlist and does not open the database. The real header still
 * replaces the fallback when ready.
 */

import {
  SIGNED_IN_PAINT_COOKIE_NAME,
  SIGNED_IN_PAINT_COOKIE_VALUE,
  signedInPaintCookiePresent,
} from "@/core/auth/signed-in-paint-cookie";

export const SESSION_MARK_ATTR = "data-session";

/** Used by tests. The inline script repeats this check before paint. */
export function sessionCookiePresent(cookie: string): boolean {
  return signedInPaintCookiePresent(cookie);
}

const escapedPaintName = SIGNED_IN_PAINT_COOKIE_NAME.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
const escapedPaintValue = SIGNED_IN_PAINT_COOKIE_VALUE.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

export const sessionInitScript = `(function(){try{if(/(?:^|;\\s*)${escapedPaintName}=${escapedPaintValue}(?:;|$)/.test(document.cookie)){document.documentElement.setAttribute(${JSON.stringify(SESSION_MARK_ATTR)},"1");}}catch(e){}})();`;