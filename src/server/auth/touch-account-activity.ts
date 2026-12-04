import { getAppDb } from "@/server/db/app-db";
import { touchAccountLastActive } from "@/server/db/repositories/accounts";

/**
 * Bump last_signed_in_at for a signed-in page visit.
 *
 * Throttling lives in the repository. A failed write is logged and
 * ignored so the page can still render. This does not call
 * publishPriceVersion().
 */
export async function touchAccountActivity(accountId: string): Promise<void> {
  try {
    const db = getAppDb();
    await touchAccountLastActive(db, { accountId, seenAt: new Date() });
  } catch (error) {
    console.error("Account activity touch failed.", error);
  }
}