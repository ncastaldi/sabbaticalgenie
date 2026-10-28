/**
 * Applies every pending migration in src/db/migrations/ and exits.
 *
 * Runs three ways, all against the same code:
 *   - locally and in CI:  `pnpm db:migrate` (Node 24 runs this .ts directly)
 *   - in the container:   bundled to dist/migrate.cjs by `pnpm build:migrate`,
 *                         and run before server.js starts (see Dockerfile)
 *
 * Needs DATABASE_URL. MIGRATIONS_DIR overrides where migrations are read from;
 * the Docker image sets it, because the bundle no longer sits beside them.
 *
 * Self-contained on purpose (no "@/..." imports), so Node can run it without a
 * bundler and esbuild can bundle it without the app's path aliases.
 */
import path from "node:path";

import { drizzle } from "drizzle-orm/node-postgres";
import { migrate } from "drizzle-orm/node-postgres/migrator";
import pg from "pg";

async function main(): Promise<void> {
  const connectionString = process.env.DATABASE_URL;
  if (!connectionString) {
    console.error("migrate: DATABASE_URL is not set");
    process.exit(1);
  }

  const migrationsFolder =
    process.env.MIGRATIONS_DIR ?? path.resolve("src/db/migrations");

  const pool = new pg.Pool({ connectionString, max: 1 });
  try {
    await migrate(drizzle(pool), { migrationsFolder });
    console.log(`migrate: up to date (${migrationsFolder})`);
  } finally {
    await pool.end();
  }
}

main().catch((error: unknown) => {
  console.error("migrate: failed", error);
  process.exit(1);
});
