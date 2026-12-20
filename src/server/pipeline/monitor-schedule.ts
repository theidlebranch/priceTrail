import * as Sentry from "@sentry/nextjs";
import { schedules } from "../../../vercel.json";
import { cronRequestAuthorized } from "./scheduled-visit";

export function monitorSchedule<Args extends unknown[]>(
  handle: (request: Request, ...args: Args) => Promise<Response>,
) {
  return async (request: Request, ...args: Args): Promise<Response> => {
    const monitorSlug = request.headers.get("ce-vssschedulename")?.trim();
    const job = Object.entries(schedules).find(([name]) => name === monitorSlug)?.[1];
    if (
      !monitorSlug || !job || !Sentry.isInitialized() ||
      !cronRequestAuthorized(request.headers.get("authorization"), process.env.CRON_SECRET) ||
      new URL(request.url).pathname !== job.path
    ) {
      return handle(request, ...args);
    }

    const checkInId = Sentry.captureCheckIn(
      { monitorSlug, status: "in_progress" },
      { schedule: { type: "crontab", value: job.schedule }, checkinMargin: 15, maxRuntime: 6 },
    );
    let status: "ok" | "error" = "error";
    try {
      const response = await handle(request, ...args);
      if (response.ok) status = "ok";
      return response;
    } finally {
      Sentry.captureCheckIn({ monitorSlug, checkInId, status });
      Sentry.logger.info("Schedule finished", { monitorSlug, status });
    }
  };
}
