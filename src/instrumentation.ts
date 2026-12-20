import { registerOTel } from "@vercel/otel";
import * as Sentry from "@sentry/nextjs";
import { sentryOptions, traceRate } from "@/lib/sentry";

export async function register() {
  const serviceName = "price-trail";
  if (!sentryOptions.dsn) {
    registerOTel({ serviceName });
    return;
  }
  if (process.env.NEXT_RUNTIME === "nodejs") {
    const { sentryProcessor } = await import("./server/sentry-traces");
    const processor = sentryProcessor(sentryOptions.dsn);
    registerOTel({ serviceName, traceSampler: "always_on", spanProcessors: processor ? ["auto", processor] : ["auto"] });
    Sentry.init({
      ...sentryOptions,
      enableOpenTelemetrySetup: false,
      integrations: [Sentry.openTelemetryIntegration()],
    });
  } else {
    registerOTel({ serviceName });
    Sentry.init({ ...sentryOptions, tracesSampleRate: traceRate });
  }
}

export const onRequestError = Sentry.captureRequestError;
