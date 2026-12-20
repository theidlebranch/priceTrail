import { BatchSpanProcessor, type ReadableSpan } from "@opentelemetry/sdk-trace";
import { getOtlpTracesEndpoint } from "@sentry/nextjs";
import { OTLPHttpProtoTraceExporter } from "@vercel/otel";

class SentryProcessor extends BatchSpanProcessor {
  override onEnd(span: ReadableSpan) {
    const context = span.spanContext();

    // Raw fetch URLs can include webhook secrets. Keep timings and route templates.
    const route = span.attributes["http.route"];
    const operation = span.attributes["next.span_type"];
    super.onEnd({
      ...span,
      spanContext: () => context,
      name: String(route ?? operation ?? span.instrumentationScope.name),
      attributes: { "http.response.status_code": span.attributes["http.status_code"] },
      status: { code: span.status.code },
      events: [],
      links: [],
    });
  }
}

export function sentryProcessor(dsn: string) {
  const endpoint = getOtlpTracesEndpoint(dsn);
  if (!endpoint) return null;
  return new SentryProcessor({ exporter: new OTLPHttpProtoTraceExporter(endpoint) });
}
