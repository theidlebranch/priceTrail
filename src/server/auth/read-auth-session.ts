import { cache } from "react";

/**
 * One Auth.js read per React render pass.
 *
 * Wrap auth() in React cache() so the header, a page loader, and
 * requireAllowedReviewer() share the same decrypt work. Server Actions
 * are not part of a render pass, so each action call still runs auth()
 * again. Callers must check AUTH_SECRET before importing this module
 * when the secret is missing.
 */
export const readAuthSession = cache(async () => {
  const { auth } = await import("@/server/auth/auth");
  return auth();
});