import { sql } from "drizzle-orm";
import { connection } from "next/server";

import { getDb } from "@/db/client";

/**
 * Liveness plus a database round trip, as JSON. Used by the Docker
 * HEALTHCHECK and the post-deploy check, so it must fail loudly: a 503 when
 * Postgres is unreachable, never a 200 page that only proves a proxy answered.
 */
export async function GET(): Promise<Response> {
  // With Cache Components on, a GET handler is prerendered at build time unless
  // it waits for a request. A cached "ok" would defeat the point.
  await connection();

  try {
    await getDb().execute(sql`select 1`);
    return Response.json({ status: "ok", database: "ok" });
  } catch {
    return Response.json(
      { status: "error", database: "unreachable" },
      { status: 503 },
    );
  }
}
