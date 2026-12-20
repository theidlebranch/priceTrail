# Sentry for PriceTrail

With NEXT_PUBLIC_SENTRY_DSN set, report Next.js browser and server errors to
theidlebranch/price-trail. Keep Vercel OpenTelemetry. Sample all traces
in development and production. Mask Replay text and inputs and block media. Keep
credentials, request bodies and arbitrary console output out of telemetry.

Use the schedule names and timing in vercel.json. Report authorized runs
and their HTTP outcome without changing the route response. A filed visit
is successful even if the source download failed. Never run a real schedule
to test monitoring. Verify a temporary error through the local app, then
remove the trigger. Deployment is separate.
