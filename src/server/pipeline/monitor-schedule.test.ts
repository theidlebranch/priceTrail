// @vitest-environment node
import { afterEach, expect, it, vi } from "vitest";
import * as Sentry from "@sentry/nextjs";
import { monitorSchedule } from "./monitor-schedule";

vi.mock("@sentry/nextjs", () => ({
  isInitialized: () => true,
  captureCheckIn: vi.fn(() => "check-id"),
  logger: { info: vi.fn() },
}));

afterEach(() => {
  vi.clearAllMocks();
  vi.unstubAllEnvs();
});

function request(name: string, secret = "local-test-secret") {
  vi.stubEnv("CRON_SECRET", "local-test-secret");
  return new Request("https://example.test/api/triggers/drain", {
    headers: { authorization: `Bearer ${secret}`, "ce-vssschedulename": name },
  });
}

it.each([[200, "ok"], [500, "error"]] as const)("reports a %i response unchanged", async (code, status) => {
  const response = new Response(null, { status: code });
  const run = monitorSchedule(async () => response);
  const monitorSlug = "drain-triggers-2";
  expect(await run(request(monitorSlug))).toBe(response);
  expect(Sentry.captureCheckIn).toHaveBeenCalledWith(
    { monitorSlug, status: "in_progress" },
    expect.objectContaining({ schedule: { type: "crontab", value: "52 */6 * * *" } }),
  );
  expect(Sentry.captureCheckIn).toHaveBeenLastCalledWith({ monitorSlug, checkInId: "check-id", status });
  expect(Sentry.logger.info).toHaveBeenCalledWith("Schedule finished", { monitorSlug, status });
});

it("ignores forged, unknown and mismatched schedules", async () => {
  const run = monitorSchedule(async () => new Response());
  await run(request("drain-triggers-1", "wrong"));
  await run(request("unknown"));
  await run(request("verify-google"));
  expect(Sentry.captureCheckIn).not.toHaveBeenCalled();
});

it("records failure and preserves a thrown error", async () => {
  const run = monitorSchedule(async () => { throw new Error("failed"); });
  await expect(run(request("drain-triggers-3"))).rejects.toThrow("failed");
  expect(Sentry.captureCheckIn).toHaveBeenLastCalledWith(expect.objectContaining({ status: "error" }));
});
