import { createDb } from "@/server/db/client";
import { touchAccountLastActive } from "@/server/db/repositories/accounts";
import { parseDatabaseEnv } from "@/server/env";

/**
 * Bump last_signed_in_at for a signed-in page visit.
 *
 * Throttling lives in the repository. A failed write is logged and
 * ignored so the page can still render. This does not call
 * publishPriceVersion().
 */
export async function touchAccountActivity(accountId: string): Promise<void> {
  try {
    const { databaseUrl } = parseDatabaseEnv(process.env);
    const { db, close } = createDb(databaseUrl);
    try {
      await touchAccountLastActive(db, { accountId, seenAt: new Date() });
    } finally {
      await close();
    }
  } catch (error) {
    console.error("Account activity touch failed.", error);
  }
}