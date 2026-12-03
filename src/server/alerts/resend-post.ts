import { type ResendMessage } from "@/core/alerts/site-email";
import { redactSecrets } from "@/server/db/seed";
import type { FetchLike } from "@/server/sources/provider-source";

/**
 * One POST to Resend.
 *
 * The host is fixed, so a setting cannot point the request somewhere
 * else. redirect manual means a 3xx is not followed, which would send
 * the API key to that next host. A failed post is logged and does not
 * throw. The key and the address are not logged.
 */

const POST_TIMEOUT_MS = 10_000;
export const RESEND_EMAILS_URL = "https://api.resend.com/emails";

export async function postResendEmail(input: {
  apiKey: string;
  message: ResendMessage;
  fetchImpl: FetchLike;
}): Promise<void> {
  const { apiKey, message } = input;
  try {
    const response = await input.fetchImpl(RESEND_EMAILS_URL, {
      method: "POST",
      redirect: "manual",
      headers: {
        authorization: `Bearer ${apiKey}`,
        "content-type": "application/json",
      },
      body: JSON.stringify({
        from: message.from,
        to: [message.to],
        subject: message.subject,
        text: message.text,
      }),
      signal: AbortSignal.timeout(POST_TIMEOUT_MS),
    });
    await response.body?.cancel();
    if (!response.ok || response.status >= 300) {
      console.error(`Email post failed: ${response.status}`);
    }
  } catch (error: unknown) {
    console.error(failureText(error, [apiKey, message.to, message.from]));
  }
}

function failureText(error: unknown, secrets: readonly string[]): string {
  const message = error instanceof Error ? error.message : "Email post failed";
  const text = message.trim() === "" ? "Email post failed" : message;
  const redacted = redactSecrets(text, secrets);
  if (redacted.startsWith("Email post failed")) {
    return redacted;
  }
  return `Email post failed: ${redacted}`;
}
