import { after, connection } from "next/server";
import { headerViewer, signedInAccountId, type HeaderViewer } from "@/core/auth/header-viewer";
import { readAllowlistForHeader, reviewAuthSecretConfigured } from "@/core/auth/review-access";

/**
 * Read the cookie for the public header.
 *
 * A missing AUTH_SECRET returns a guest and does not load the login
 * library, same as the review proxy. When the secret is set, connection()
 * runs before Auth.js. Auth.js reads the cookie with crypto, and Next.js
 * refuses to prerender that. A broken allowlist does the same for the
 * header: the visitor stays a member and review links stay hidden. /review
 * still parses the list itself and stays closed. A signed-in visit also
 * schedules a throttled last_signed_in_at bump after the viewer returns.
 */
export async function readHeaderViewer(): Promise<HeaderViewer> {
  if (!reviewAuthSecretConfigured(process.env)) {
    return { role: "guest" };
  }

  await connection();
  const { auth } = await import("@/server/auth/auth");
  const session = await auth();
  if (session == null) {
    return { role: "guest" };
  }

  const accountId = signedInAccountId(session);
  if (accountId !== null) {
    const { touchAccountActivity } = await import("@/server/auth/touch-account-activity");
    after(() => touchAccountActivity(accountId));
  }

  const allowlistRead = readAllowlistForHeader(process.env.REVIEWER_ALLOWLIST);
  if (!allowlistRead.ok) {
    console.error("Reviewer allowlist could not be read. The header will not show Review.");
  }
  const allowlist = allowlistRead.allowlist;
  return headerViewer({
    secretConfigured: true,
    session,
    allowlist,
  });
}