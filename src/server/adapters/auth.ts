/**
 * Authentication (ADR-019). The rest of the app asks "who is signed in?" and
 * never learns that Better Auth answered. This is the only file that imports
 * `better-auth`.
 *
 * Passwordless: magic links today; Google, Microsoft, LinkedIn and passkeys
 * plug in here later. Better Auth stores users, sessions and linked accounts
 * in our Postgres through its Drizzle adapter, in the tables defined in
 * src/db/schema.ts.
 *
 * Two rules Better Auth has no setting for are enforced here:
 * - Provider profile photos are never stored (ADR-019, ADR-013).
 * - Admin sessions last 12 hours from sign-in, not 30 days. Better Auth has
 *   one session length and every refresh extends it, so an admin session is
 *   created short, never refreshed, and refused once 12 hours old.
 */
import { betterAuth } from "better-auth";
import { drizzleAdapter } from "better-auth/adapters/drizzle";
import { magicLink } from "better-auth/plugins/magic-link";
import { eq } from "drizzle-orm";

import type { Database } from "@/db/client";
import { accounts, sessions, users, verifications } from "@/db/schema";

export type SignedInUser = {
  id: string;
  email: string;
  name: string;
  /** From ADMIN_EMAILS, and only once the email is verified. */
  isAdmin: boolean;
};

export type AuthSession = {
  user: SignedInUser;
  expiresAt: Date;
};

/** Delivers a magic link. The email adapter fills this; dev prints it. */
export type MagicLinkSender = (message: {
  email: string;
  url: string;
}) => Promise<void>;

export interface Auth {
  /** Serves Better Auth's endpoints under /api/auth. */
  handler(request: Request): Promise<Response>;
  /** The signed-in user for a request, or null. */
  getSession(headers: Headers): Promise<AuthSession | null>;
  /**
   * Emails a sign-in link. The first use of a link creates the account:
   * there is no separate sign-up (ADR-019).
   */
  requestMagicLink(input: {
    email: string;
    callbackURL: string;
    headers: Headers;
  }): Promise<void>;
}

// 30 days rolling for candidates and employers; 12 hours for admins (ADR-019).
const SESSION_SECONDS = 30 * 86_400;
export const SESSION_MS = SESSION_SECONDS * 1000;
export const ADMIN_SESSION_MS = 12 * 3_600_000;

type BetterAuthOptions = {
  db: Database;
  secret: string;
  baseURL: string;
  /** Lowercased, as getAuthEnv() returns them. */
  adminEmails: readonly string[];
  sendMagicLink: MagicLinkSender;
};

export function createBetterAuth(options: BetterAuthOptions): Auth {
  const { db, secret, baseURL, adminEmails, sendMagicLink } = options;

  const isAdmin = (user: { email: string; emailVerified: boolean }) =>
    user.emailVerified && adminEmails.includes(user.email.toLowerCase());

  async function userById(id: string) {
    const [user] = await db
      .select({ email: users.email, emailVerified: users.emailVerified })
      .from(users)
      .where(eq(users.id, id));
    return user;
  }

  const auth = betterAuth({
    secret,
    baseURL,
    database: drizzleAdapter(db, {
      provider: "pg",
      schema: { users, sessions, accounts, verifications },
      usePlural: true,
    }),
    // Ids come from the database's uuidv7() default, like every other table.
    advanced: { database: { generateId: false } },
    // Better Auth's anonymous usage telemetry stays off: it reports to its
    // maintainers, gives the platform nothing back, and nothing leaves the
    // stack unless we chose it (ADR-006, ADR-010). It is already off by
    // default; stating it guards against that default changing. Setting
    // BETTER_AUTH_TELEMETRY=1 in the environment would override this, so
    // never set it.
    telemetry: { enabled: false },
    session: { expiresIn: SESSION_SECONDS },
    account: {
      accountLinking: {
        enabled: true,
        // Never trust a provider's unverified email: linking on it would let
        // anyone claim an account by registering its address elsewhere.
        trustedProviders: [],
        // A signed-in candidate may link a method with another email.
        allowDifferentEmails: true,
      },
    },
    plugins: [
      magicLink({
        sendMagicLink: ({ email, url }) => sendMagicLink({ email, url }),
        // The default stores the token as sent, so anyone who could read the
        // database or a backup could use a live link to sign in as someone.
        storeToken: "hashed",
      }),
    ],
    databaseHooks: {
      user: {
        create: {
          before: async (user) => ({ data: { ...user, image: null } }),
        },
        update: {
          before: async (user) =>
            "image" in user ? { data: { ...user, image: null } } : undefined,
        },
      },
      session: {
        create: {
          before: async (session) => {
            const user = await userById(session.userId);
            if (!user || !isAdmin(user)) return;
            return {
              data: {
                ...session,
                expiresAt: new Date(Date.now() + ADMIN_SESSION_MS),
              },
            };
          },
        },
      },
    },
  });

  return {
    handler: (request) => auth.handler(request),

    async getSession(headers) {
      // Read without refreshing first. A refresh resets expiry to 30 days,
      // and for a session created 12 hours long it is due at once, so an
      // admin session must never be refreshed.
      let result = await auth.api.getSession({
        headers,
        query: { disableRefresh: true },
      });
      if (!result) return null;
      const admin = isAdmin(result.user);
      if (!admin) {
        // Candidates and employers roll: read again, letting Better Auth
        // refresh when it is due.
        result = await auth.api.getSession({ headers });
        if (!result) return null;
      }
      const { session, user } = result;
      if (
        admin &&
        Date.now() - session.createdAt.getTime() >= ADMIN_SESSION_MS
      ) {
        // 12 hours from sign-in, whatever the stored expiry says: this also
        // catches a 30-day session whose email was added to ADMIN_EMAILS
        // later. End it for good.
        await db.delete(sessions).where(eq(sessions.id, session.id));
        return null;
      }
      return {
        user: {
          id: user.id,
          email: user.email,
          name: user.name,
          isAdmin: admin,
        },
        expiresAt: admin
          ? new Date(
              Math.min(
                session.expiresAt.getTime(),
                session.createdAt.getTime() + ADMIN_SESSION_MS,
              ),
            )
          : session.expiresAt,
      };
    },

    async requestMagicLink({ email, callbackURL, headers }) {
      await auth.api.signInMagicLink({
        body: { email, callbackURL },
        headers,
      });
    },
  };
}
