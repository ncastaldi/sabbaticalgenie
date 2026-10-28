import { connection } from "next/server";

import { auth } from "@/server/auth";

/**
 * Better Auth's endpoints (ADR-019): magic-link verification, sign-out and
 * session reads, all under /api/auth. The adapter owns what each one does;
 * this file only hands the request over.
 */
async function handle(request: Request): Promise<Response> {
  // Every answer depends on the caller's cookies or token, so it must never
  // be prerendered or shared.
  await connection();
  return auth().handler(request);
}

export { handle as GET, handle as POST };
