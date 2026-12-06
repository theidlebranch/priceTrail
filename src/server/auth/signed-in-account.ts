import { connection } from "next/server";
import { reviewAuthSecretConfigured } from "@/core/auth/review-access";
import { signedInAccountId } from "@/core/auth/header-viewer";
import { readAuthSession } from "@/server/auth/read-auth-session";

/**
 * The account id on a public page, or null when the visitor is signed out.
 *
 * A missing AUTH_SECRET does not load the login library. A cookie with a
 * name and no stable account id is signed out. This does not check the
 * reviewer allowlist.
 *
 * connection() runs before Auth.js. Opening the cookie uses
 * crypto.getRandomValues(), and Next.js refuses to prerender that
 * unless the read has already waited for the request. A server action
 * already has a request, so the same call just resolves there.
 */
export async function readSignedInAccountId(): Promise<string | null> {
  if (!reviewAuthSecretConfigured(process.env)) {
    return null;
  }

  await connection();
  const session = await readAuthSession();
  return signedInAccountId(session);
}
