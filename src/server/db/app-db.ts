import { drizzle, type PostgresJsDatabase } from "drizzle-orm/postgres-js";
import postgres from "postgres";
import { connectionOptions } from "@/server/db/client";
import * as schema from "@/server/db/schema";
import { parseDatabaseEnv } from "@/server/env";

type Schema = typeof schema;

type AppDbStore = {
  url: string;
  client: postgres.Sql;
  db: PostgresJsDatabase<Schema>;
};

const globalStore = globalThis as typeof globalThis & {
  priceTrailAppDb?: AppDbStore;
};

/**
 * Drizzle client reused for app page loads and their follow-up writes
 * such as touchAccountActivity. One postgres.js connection (max: 1)
 * stays warm across visits in this server process.
 *
 * Do not call close() on this client. Scripts, the proxy 404 checks,
 * API routes, and tests use createDb() and close after each job.
 */
export function getAppDb(): PostgresJsDatabase<Schema> {
  const { databaseUrl } = parseDatabaseEnv(process.env);
  const stored = globalStore.priceTrailAppDb;
  if (stored !== undefined && stored.url === databaseUrl) {
    return stored.db;
  }

  if (stored !== undefined) {
    void stored.client.end({ timeout: 5 });
  }

  const client = postgres(databaseUrl, connectionOptions(databaseUrl));
  const db = drizzle(client, { schema });
  globalStore.priceTrailAppDb = { url: databaseUrl, client, db };
  return db;
}