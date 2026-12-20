import * as Sentry from "@sentry/nextjs";
import { sentryOptions, traceRate } from "@/lib/sentry";

if (sentryOptions.dsn) {
  Sentry.init({
    ...sentryOptions,
    tracesSampleRate: traceRate,
    replaysSessionSampleRate: 0.01,
    replaysOnErrorSampleRate: 1,
    integrations: [
      Sentry.replayIntegration({
        maskAllText: true,
        maskAllInputs: true,
        blockAllMedia: true,
        networkCaptureBodies: false,
        networkDetailAllowUrls: [],
        beforeAddRecordingEvent(event) {
          return event.data.tag === "breadcrumb" ? null : event;
        },
      }),
    ],
  });
}

export const onRouterTransitionStart = Sentry.captureRouterTransitionStart;
