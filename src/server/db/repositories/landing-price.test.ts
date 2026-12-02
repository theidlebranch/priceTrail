// @vitest-environment node

import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { createDb } from "@/server/db/client";
import { findLandingPrice } from "@/server/db/repositories/landing-price";
import { parseDatabaseEnv } from "@/server/env";

const databaseUrl = process.env.DATABASE_URL?.trim() ?? "";

describe.skipIf(databaseUrl.length === 0)("findLandingPrice", () => {
  let close: (() => Promise<void>) | undefined;
  let db: ReturnType<typeof createDb>["db"];

  beforeAll(() => {
    const parsed = parseDatabaseEnv({ DATABASE_URL: databaseUrl });
    const opened = createDb(parsed.databaseUrl);
    db = opened.db;
    close = () => opened.close();
  });

  afterAll(async () => {
    await close?.();
  });

  it("returns a spotlight model when prices are published", async () => {
    const read = await findLandingPrice(db);
    expect(read).not.toBeNull();
    if (read === null) {
      return;
    }
    expect(read.labSlug.length).toBeGreaterThan(0);
    expect(read.modelSlug.length).toBeGreaterThan(0);
    expect(read.detail.offerings).toHaveLength(1);
    expect(read.meta.sourceUrl.startsWith("https://")).toBe(true);
  });
});