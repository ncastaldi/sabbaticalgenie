import { eq, sql } from "drizzle-orm";
import { afterAll, beforeAll, describe, expect, it } from "vitest";

import { sessions, users, verifications } from "@/db/schema";
import {
  ADMIN_SESSION_MS,
  createBetterAuth,
  SESSION_MS,
  type Auth,
} from "@/server/adapters/auth";
import { createScratchDatabase } from "./scratch-database";

// Real Better Auth against a real Postgres. The only stand-in is the magic
// link sender, which collects links instead of emailing them: it is the seam
// the email adapter will fill.
let scratch: Awaited<ReturnType<typeof createScratchDatabase>>;
let auth: Auth;
const sent: { email: string; url: string }[] = [];

beforeAll(async () => {
  scratch = await createScratchDatabase();
  auth = createBetterAuth({
    db: scratch.db,
    secret: "test-secret-0123456789abcdef0123456789abcdef",
    baseURL: "http://localhost:3000",
    adminEmails: ["admin@example.com", "stale-admin@example.com"],
    sendMagicLink: async (message) => {
      sent.push(message);
    },
  });
});

afterAll(async () => {
  await scratch?.drop();
});

async function requestLink(email: string) {
  await auth.requestMagicLink({
    email,
    callbackURL: "/",
    headers: new Headers(),
  });
  const message = sent.at(-1);
  expect(message?.email).toBe(email);
  return message!.url;
}

/** Follows a magic link and returns the cookies it sets, as a request would send them. */
async function redeem(url: string) {
  const response = await auth.handler(new Request(url));
  const cookies = response.headers
    .getSetCookie()
    .map((cookie) => cookie.split(";")[0])
    .join("; ");
  expect(cookies).not.toBe("");
  return new Headers({ cookie: cookies });
}

async function signIn(email: string) {
  return redeem(await requestLink(email));
}

const near = (actual: Date, expectedMs: number) =>
  expect(Math.abs(actual.getTime() - expectedMs)).toBeLessThan(60_000);

describe("magic-link sign-in", () => {
  it("stores a pending token when a link is requested, hashed", async () => {
    const url = await requestLink("pending@example.com");
    const token = new URL(url).searchParams.get("token");
    expect(token).toBeTruthy();

    const rows = await scratch.db.select().from(verifications);
    expect(rows.length).toBeGreaterThan(0);
    // A database or backup reader must not find a usable link token.
    for (const row of rows) {
      expect(`${row.identifier} ${row.value}`).not.toContain(token!);
    }
  });

  it("creates the account and a session on first use, with no sign-up step", async () => {
    const headers = await signIn("new@example.com");
    const session = await auth.getSession(headers);

    expect(session?.user).toMatchObject({
      email: "new@example.com",
      isAdmin: false,
    });
    const [user] = await scratch.db
      .select()
      .from(users)
      .where(eq(users.email, "new@example.com"));
    expect(user.emailVerified).toBe(true);
    expect(user.image).toBeNull();
  });

  it("refuses a link that has already been used", async () => {
    const url = await requestLink("once@example.com");
    await redeem(url);
    const again = await auth.handler(new Request(url));
    expect(again.headers.getSetCookie().join()).not.toMatch(
      /session_token=[^;]/,
    );
  });

  it("signs a returning person in to the same account", async () => {
    const first = await auth.getSession(await signIn("return@example.com"));
    const second = await auth.getSession(await signIn("return@example.com"));

    expect(second?.user.id).toBe(first?.user.id);
    const rows = await scratch.db
      .select()
      .from(users)
      .where(eq(users.email, "return@example.com"));
    expect(rows).toHaveLength(1);
  });

  it("has no session without a cookie", async () => {
    expect(await auth.getSession(new Headers())).toBeNull();
  });
});

describe("session length (ADR-019)", () => {
  it("gives candidates and employers 30 days", async () => {
    const session = await auth.getSession(await signIn("member@example.com"));
    near(session!.expiresAt, Date.now() + SESSION_MS);
  });

  it("rolls a candidate or employer session forward as it is used", async () => {
    const headers = await signIn("rolling@example.com");
    const session = await auth.getSession(headers);

    // As if last refreshed 20 days ago: due, since refreshes come daily.
    await scratch.db
      .update(sessions)
      .set({ expiresAt: sql`now() + interval '10 days'` })
      .where(eq(sessions.userId, session!.user.id));

    const refreshed = await auth.getSession(headers);
    near(refreshed!.expiresAt, Date.now() + SESSION_MS);
  });

  it("gives an ADMIN_EMAILS address admin status and 12 hours", async () => {
    const session = await auth.getSession(await signIn("admin@example.com"));
    expect(session?.user.isAdmin).toBe(true);
    near(session!.expiresAt, Date.now() + ADMIN_SESSION_MS);

    // The stored row, not just what getSession reports: the cookie's lifetime
    // and any other reader of `sessions` go by this.
    const stored = await scratch.db
      .select({ expiresAt: sessions.expiresAt })
      .from(sessions)
      .where(eq(sessions.userId, session!.user.id));
    for (const row of stored) {
      near(row.expiresAt, Date.now() + ADMIN_SESSION_MS);
    }
    expect(stored.length).toBeGreaterThan(0);
  });

  it("refuses an admin session older than 12 hours, even if refreshed", async () => {
    const headers = await signIn("stale-admin@example.com");
    const session = await auth.getSession(headers);

    // As if it signed in 13 hours ago and a refresh pushed expiry out 30 days.
    await scratch.db
      .update(sessions)
      .set({
        createdAt: sql`now() - interval '13 hours'`,
        expiresAt: sql`now() + interval '30 days'`,
      })
      .where(eq(sessions.userId, session!.user.id));

    expect(await auth.getSession(headers)).toBeNull();
    const left = await scratch.db
      .select()
      .from(sessions)
      .where(eq(sessions.userId, session!.user.id));
    expect(left).toHaveLength(0);
  });
});
