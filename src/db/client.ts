import { drizzle, type NodePgDatabase } from "drizzle-orm/node-postgres";
import pg from "pg";

import { getServerEnv } from "@/lib/env";
import * as schema from "./schema";

export type Database = NodePgDatabase<typeof schema>;

// One pool per server process. In development, Next re-evaluates modules on
// every edit, so the pool is parked on globalThis to stop each reload from
// opening a fresh set of connections.
const globalForDb = globalThis as unknown as { sabbaticalgenieDb?: Database };

export function getDb(): Database {
  if (!globalForDb.sabbaticalgenieDb) {
    const pool = new pg.Pool({
      connectionString: getServerEnv().DATABASE_URL,
    });
    // Must match drizzle.config.ts: that casing only shapes migrations, and
    // without it here queries would name columns in camelCase.
    globalForDb.sabbaticalgenieDb = drizzle(pool, {
      schema,
      casing: "snake_case",
    });
  }
  return globalForDb.sabbaticalgenieDb;
}
