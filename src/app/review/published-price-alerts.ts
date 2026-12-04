import { priceAlertEvents, type SiteAlertEvent } from "@/core/alerts/site-alert";
import {
  deliveriesAfterPublish,
  emailsAfterPublish,
  postFollowAlerts,
  type FollowAlertDelivery,
  type FollowEmailDelivery,
} from "@/server/alerts/follow-alerts";
import { postFollowEmails } from "@/server/alerts/post-follow-email";
import { readAlertWebhookKeyOrNull } from "@/server/alerts/webhook-seal";
import { postDiscordAlert } from "@/server/alerts/post-discord-alert";
import { postSiteEmail } from "@/server/alerts/post-site-email";
import { postSlackAlert } from "@/server/alerts/post-slack-alert";
import type { AlertWebhookDb } from "@/server/db/repositories/alert-webhooks";
import { redactDatabaseUrl } from "@/server/db/seed";

/**
 * Site and follower alerts after a reviewer publishes a price.
 *
 * Called only from confirm and add-and-publish actions. A failed lookup
 * or post is logged and does not throw. A failed post does not undo
 * the price. This file does not call publishPriceVersion().
 */

type ReviewPriceAlerts = {
  events: SiteAlertEvent[];
  deliveries: FollowAlertDelivery[];
  followEmails: FollowEmailDelivery[];
};

export const noPriceAlerts: ReviewPriceAlerts = {
  events: [],
  deliveries: [],
  followEmails: [],
};

export async function alertsAfterPublishedPrice(
  db: AlertWebhookDb,
  input: { labSlug: string; modelSlug: string },
): Promise<ReviewPriceAlerts> {
  const events = priceAlertEvents({
    published: true,
    lab: input.labSlug,
    model: input.modelSlug,
  });
  let deliveries: FollowAlertDelivery[] = [];
  let followEmails: FollowEmailDelivery[] = [];
  try {
    deliveries = await deliveriesAfterPublish(db, {
      published: true,
      labSlug: input.labSlug,
      modelSlug: input.modelSlug,
    });
  } catch (error: unknown) {
    const message = error instanceof Error ? error.message : "Follower lookup failed";
    console.error(redactDatabaseUrl(message));
  }
  try {
    followEmails = await emailsAfterPublish(db, {
      published: true,
      labSlug: input.labSlug,
      modelSlug: input.modelSlug,
    });
  } catch (error: unknown) {
    const message = error instanceof Error ? error.message : "Follower email lookup failed";
    console.error(redactDatabaseUrl(message));
  }
  return { events, deliveries, followEmails };
}

export async function postReviewPriceAlerts(
  alerts: ReviewPriceAlerts,
  env: NodeJS.Dict<string>,
): Promise<void> {
  try {
    await postDiscordAlert({ events: alerts.events, env, fetchImpl: fetch });
  } catch {
    console.error("Discord post failed");
  }
  try {
    await postSlackAlert({ events: alerts.events, env, fetchImpl: fetch });
  } catch {
    console.error("Slack post failed");
  }
  try {
    await postSiteEmail({ events: alerts.events, env, fetchImpl: fetch });
  } catch {
    console.error("Email post failed");
  }
  try {
    await postFollowAlerts({
      deliveries: alerts.deliveries,
      fetchImpl: fetch,
      key: readAlertWebhookKeyOrNull(env),
    });
  } catch {
    console.error("Follower post failed");
  }
  try {
    await postFollowEmails({ deliveries: alerts.followEmails, env, fetchImpl: fetch });
  } catch {
    console.error("Follower email failed");
  }
}