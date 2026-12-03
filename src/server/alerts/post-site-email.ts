import { siteAlertLines, type SiteAlertEvent } from "@/core/alerts/site-alert";
import { readFromAddress, readInboxAddress, readResendKey, resendMessage } from "@/core/alerts/site-email";
import { postResendEmail } from "@/server/alerts/resend-post";
import type { FetchLike } from "@/server/sources/provider-source";

/**
 * Send one site-wide email through Resend.
 *
 * The caller passes fetch, so a test never calls Resend. A missing key,
 * From address, or inbox skips the send. A broken address is logged as
 * ignored and is not printed. A failed post does not throw, so a visit
 * or a published price stays as it was. This file does not call
 * publishPriceVersion().
 */

export async function postSiteEmail(input: {
  events: readonly SiteAlertEvent[];
  env: NodeJS.Dict<string>;
  fetchImpl: FetchLike;
}): Promise<void> {
  let text: string;
  try {
    text = siteAlertLines(input.events);
  } catch (error: unknown) {
    const message = error instanceof Error ? error.message : "Email post failed";
    console.error(message.trim() === "" ? "Email post failed" : `Email post failed: ${message}`);
    return;
  }
  if (text === "") {
    return;
  }

  const key = readResendKey(input.env.RESEND_API_KEY);
  const from = readFromAddress(input.env.SITE_ALERT_FROM);
  const inbox = readInboxAddress(input.env.SITE_ALERT_INBOX);
  if (key.kind === "missing" || from.kind === "missing" || inbox.kind === "missing") {
    return;
  }
  if (key.kind === "ignored" || from.kind === "ignored" || inbox.kind === "ignored") {
    console.error("Email settings were ignored");
    return;
  }

  await postResendEmail({
    apiKey: key.value,
    message: resendMessage({ from: from.value, to: inbox.value, text }),
    fetchImpl: input.fetchImpl,
  });
}
