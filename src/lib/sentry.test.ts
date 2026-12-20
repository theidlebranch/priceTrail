// @vitest-environment node
import { afterEach, expect, it, vi } from "vitest";
import { sentryOptions } from "./sentry";

afterEach(() => vi.unstubAllEnvs());

it("filters credentials in nested errors and drops request data", () => {
  vi.stubEnv("IA_SECRET_KEY", "fake-archive-key");
  const event = sentryOptions.beforeSend({
    type: undefined,
    request: { data: "private" },
    extra: { note: "private" },
    user: { email: "private@example.test" },
    exception: {
      values: [
        { value: "Unexpected response" },
        { value: "Failed with fake-archive-key" },
        { value: "Failed at https://example.test/secret" },
      ],
    },
  });
  expect(event).toEqual({
    exception: {
      values: [{ value: "Unexpected response" }, { value: "[Filtered]" }, { value: "[Filtered]" }],
    },
  });
});

it("allows only schedule outcome logs and expected fields", () => {
  expect(sentryOptions.beforeSendLog({ level: "info", message: "private" })).toBeNull();
  const log = sentryOptions.beforeSendLog({
    level: "info",
    message: "Schedule finished",
    attributes: { monitorSlug: "verify-google", status: "ok", body: "private" },
  });
  expect(log?.attributes).toEqual({ monitorSlug: "verify-google", status: "ok" });
});
