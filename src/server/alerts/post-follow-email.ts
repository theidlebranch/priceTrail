import { readFromAddress, readInboxAddress, readResendKey, resendMessage } from "@/core/alerts/site-email";
import type { FollowEmailDelivery } from "@/server/alerts/follow-alerts";
import { postResendEmail } from "@/server/alerts/resend-post";
import type { FetchLike } from "@/server/sources/provider-source";

/**
 * Tell each follower about one published price by email.
 *
 * One POST per account, so one address is never shown to another
 * person. A blank address skips that account. A missing key or From
 * address skips every send when there is someone to tell. A failed
 * post is logged and does not throw. This file does not call
 * publishPriceVersion().
 */

export async function postFollowEmails(input: {
  deliveries: readonly FollowEmailDelivery[];
  env: NodeJS.Dict<string>;
  fetchImpl: FetchLike;
}): Promise<void> {
  if (input.deliveries.length === 0) {
    return;
  }
  const key = readResendKey(input.env.RESEND_API_KEY);
  const from = readFromAddress(input.env.SITE_ALERT_FROM);
  if (key.kind === "missing") {
    console.error("RESEND_API_KEY is missing.");
    return;
  }
  if (from.kind === "missing") {
    console.error("SITE_ALERT_FROM is missing.");
    return;
  }
  if (key.kind === "ignored" || from.kind === "ignored") {
    console.error("Email settings were ignored");
    return;
  }

  await Promise.all(
    input.deliveries.map((delivery) =>
      postOne({
        apiKey: key.value,
        from: from.value,
        delivery,
        fetchImpl: input.fetchImpl,
      }),
    ),
  );
}

async function postOne(input: {
  apiKey: string;
  from: string;
  delivery: FollowEmailDelivery;
  fetchImpl: FetchLike;
}): Promise<void> {
  if (input.delivery.line.trim() === "") {
    return;
  }
  const to = readInboxAddress(input.delivery.email);
  if (to.kind === "missing") {
    return;
  }
  if (to.kind === "ignored") {
    console.error("Email settings were ignored");
    return;
  }
  await postResendEmail({
    apiKey: input.apiKey,
    message: resendMessage({ from: input.from, to: to.value, text: input.delivery.line }),
    fetchImpl: input.fetchImpl,
  });
}
