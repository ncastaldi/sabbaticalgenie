import { randomBytes } from "node:crypto";

import { drizzle } from "drizzle-orm/node-postgres";
import { migrate } from "drizzle-orm/node-postgres/migrator";
import pg from "pg";

import * as schema from "@/db/schema";

// A brand-new, fully migrated database per test file, dropped afterwards.
// Against the shared dev database a constraint test could pass on leftover
// rows, or fail on them.
export async function createScratchDatabase() {
  const databaseUrl = process.env.DATABASE_URL;
  if (!databaseUrl) {
    throw new Error(
      "Integration tests need DATABASE_URL. Start Postgres with `docker compose up -d db` and copy .env.example to .env.",
    );
  }

  const name = `sg_test_${randomBytes(4).toString("hex")}`;
  const url = new URL(databaseUrl);
  url.pathname = `/${name}`;

  const admin = new pg.Client({ connectionString: databaseUrl });
  await admin.connect();
  await admin.query(`create database ${name}`);

  const pool = new pg.Pool({ connectionString: url.toString() });
  // pool.end() resolves once clients leave the pool, before their sockets
  // close. A forced drop in that gap kills a closing connection, whose FATAL
  // 57P01 then surfaces as an uncaught error (seen in CI on auth.test.ts).
  // The pool emits "remove" only once a client has finished closing.
  const closed: Promise<void>[] = [];
  pool.on("connect", (client) => {
    closed.push(
      new Promise((resolve) => {
        const onRemove = (removed: pg.PoolClient) => {
          if (removed !== client) return;
          pool.off("remove", onRemove);
          resolve();
        };
        pool.on("remove", onRemove);
      }),
    );
  });
  const db = drizzle(pool, { schema, casing: "snake_case" });
  await migrate(db, { migrationsFolder: "src/db/migrations" });

  return {
    db,
    pool,
    async drop() {
      await pool.end();
      await Promise.all(closed);
      await admin.query(`drop database if exists ${name} with (force)`);
      await admin.end();
    },
  };
}
