/**
 * Before-paint mark for a signed-in Account.
 *
 * Auth.js stores the session in an encrypted cookie. Decrypting it needs
 * the login library and suspends the header. This script only looks for
 * the cookie name. It does not read the allowlist and does not open the
 * database. The real header still replaces the fallback when ready.
 *
 * The pattern matches authjs.session-token, the __Secure- form, and
 * chunked names such as authjs.session-token.0.
 */

export const SESSION_MARK_ATTR = "data-session";

const SESSION_COOKIE_PATTERN = /authjs\.session-token/;

/** Used by tests. The inline script repeats this check before paint. */
export function sessionCookiePresent(cookie: string): boolean {
  return SESSION_COOKIE_PATTERN.test(cookie);
}

export const sessionInitScript = `(function(){try{if(/authjs\\.session-token/.test(document.cookie)){document.documentElement.setAttribute(${JSON.stringify(SESSION_MARK_ATTR)},"1");}}catch(e){}})();`;
