import { execFileSync } from "node:child_process";
import { randomBytes } from "node:crypto";

import pg from "pg";
import { afterAll, beforeAll, describe, expect, it } from "vitest";

// Runs the real migration entry point against a real Postgres (CI's service
// container, or `docker compose up -d db` locally), then checks the database
// it left behind. Each run migrates a brand-new, throwaway database: against
// the already-migrated dev database every assertion would pass even if a
// migration were broken.
const databaseUrl = process.env.DATABASE_URL;
if (!databaseUrl) {
  throw new Error(
    "Integration tests need DATABASE_URL. Start Postgres with `docker compose up -d db` and copy .env.example to .env.",
  );
}

const scratchName = `sg_migrations_${randomBytes(4).toString("hex")}`;
const scratchUrl = (() => {
  const url = new URL(databaseUrl);
  url.pathname = `/${scratchName}`;
  return url.toString();
})();

let admin: pg.Client;
let scratch: pg.Client;

function runMigrations(): void {
  execFileSync(process.execPath, ["src/db/migrate.ts"], {
    env: { ...process.env, DATABASE_URL: scratchUrl },
    stdio: "pipe",
  });
}

beforeAll(async () => {
  admin = new pg.Client({ connectionString: databaseUrl });
  await admin.connect();
  await admin.query(`create database ${scratchName}`);
  scratch = new pg.Client({ connectionString: scratchUrl });
  await scratch.connect();
});

afterAll(async () => {
  await scratch?.end();
  await admin.query(`drop database if exists ${scratchName} with (force)`);
  await admin.end();
});

describe("database migrations", () => {
  it("apply to an empty database and enable the extensions search depends on", async () => {
    runMigrations();

    const { rows } = await scratch.query<{ extname: string }>(
      "select extname from pg_extension where extname = any($1) order by extname",
      [["btree_gist", "pg_trgm"]],
    );
    expect(rows.map((row) => row.extname)).toEqual(["btree_gist", "pg_trgm"]);
  });

  it("are idempotent: a second run applies nothing and succeeds", async () => {
    const count = async () =>
      (
        await scratch.query<{ n: number }>(
          "select count(*)::int as n from drizzle.__drizzle_migrations",
        )
      ).rows[0].n;

    const before = await count();
    runMigrations();
    expect(await count()).toBe(before);
  });
});
