import type { ErrorEvent, Log } from "@sentry/nextjs";

export const traceRate = 1;

function filterMessage(message: string) {
  if (/:\/\/|bearer\s|token[=:]|secret[=:]|password[=:]/i.test(message)) return "[Filtered]";
  if (typeof window === "undefined") {
    for (const [name, value] of Object.entries(process.env)) {
      if (value && /_(KEY|SECRET|TOKEN|URL)$/.test(name) && message.includes(value)) {
        return "[Filtered]";
      }
    }
  }
  return message;
}

export const sentryOptions = {
  dsn: process.env.NEXT_PUBLIC_SENTRY_DSN,
  sendDefaultPii: false,
  enableLogs: true,
  maxBreadcrumbs: 0,
  beforeSendLog(log: Log) {
    if (log.message !== "Schedule finished") return null;
    const { monitorSlug, status } = log.attributes ?? {};
    return { ...log, attributes: { monitorSlug, status } };
  },
  beforeSend(event: ErrorEvent) {
    delete event.request;
    delete event.user;
    delete event.extra;
    delete event.breadcrumbs;
    if (event.message) event.message = filterMessage(event.message);
    for (const exception of event.exception?.values ?? []) {
      if (exception.value) exception.value = filterMessage(exception.value);
      for (const frame of exception.stacktrace?.frames ?? []) delete frame.vars;
    }
    return event;
  },
};
