/**
 * Authentication (ADR-019). The rest of the app asks "who is signed in?" and
 * never learns that Better Auth answered. This is the only file that imports
 * `better-auth`.
 *
 * Passwordless: magic links and passkeys today; Google, Microsoft and
 * LinkedIn plug in here later. Better Auth stores users, sessions, linked
 * accounts and passkeys in our Postgres through its Drizzle adapter, in the
 * tables defined in src/db/schema.ts.
 *
 * Rules Better Auth has no setting for are enforced here:
 * - Provider profile photos are never stored (ADR-019, ADR-013).
 * - Admin sessions last 12 hours from sign-in, not 30 days. Better Auth has
 *   one session length and every refresh extends it, so an admin session is
 *   created short, never refreshed, and refused once 12 hours old.
 * - The admin area needs a passkey as well as the admin email (ADR-019).
 *   Better Auth records nothing about how a session was signed in, so the
 *   session hook stores it, and only a passkey session is an admin's.
 * - A passkey proves the person, not just the device: one used without its
 *   PIN or biometric is refused, which Better Auth allows by default.
 */
import { passkey } from "@better-auth/passkey";
import { APIError, betterAuth } from "better-auth";
import { drizzleAdapter } from "better-auth/adapters/drizzle";
import { magicLink } from "better-auth/plugins/magic-link";
import { eq } from "drizzle-orm";

import type { Database } from "@/db/client";
import {
  accounts,
  passkeys,
  sessions,
  users,
  verifications,
} from "@/db/schema";

export type SignedInUser = {
  id: string;
  email: string;
  name: string;
  /**
   * From ADMIN_EMAILS, only once the email is verified, and only in a session
   * signed in with a passkey.
   */
  isAdmin: boolean;
  /**
   * An admin email signed in some other way: the admin area should ask for a
   * passkey sign-in, or for a passkey to be added first.
   */
  adminNeedsPasskey: boolean;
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

/** Shown in the device's passkey prompt. The public name is still open. */
const APP_NAME = "SabbaticalGenie";

/** How a session was signed in, from the endpoint that created it. */
export type SignInMethod = "magic-link" | "passkey";

const SIGN_IN_ENDPOINTS: Record<string, SignInMethod> = {
  "/magic-link/verify": "magic-link",
  "/passkey/verify-authentication": "passkey",
};

/**
 * Any other endpoint that creates a session gets null, which never counts as
 * a passkey, so a new way to sign in cannot reach the admin area until it is
 * listed above.
 */
export function signInMethodFor(path: string | undefined): SignInMethod | null {
  return (path && SIGN_IN_ENDPOINTS[path]) || null;
}

function refuseUnverifiedPasskey(userVerified: boolean) {
  if (!userVerified) {
    throw new APIError("UNAUTHORIZED", {
      message: "Use your passkey with its PIN, fingerprint or face check.",
    });
  }
}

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

  // An admin email is half of admin access; the passkey session is the other.
  const hasAdminEmail = (user: { email: string; emailVerified: boolean }) =>
    user.emailVerified && adminEmails.includes(user.email.toLowerCase());

  // Passkeys are bound to this origin. Left unset, Better Auth would accept
  // whatever origin the request's own Origin header claims.
  const { hostname: rpID, origin } = new URL(baseURL);

  async function userById(id: string) {
    const [user] = await db
      .select({ email: users.email, emailVerified: users.emailVerified })
      .from(users)
      .where(eq(users.id, id));
    return user;
  }

  const auth = betterAuth({
    appName: APP_NAME,
    secret,
    baseURL,
    database: drizzleAdapter(db, {
      provider: "pg",
      schema: { users, sessions, accounts, verifications, passkeys },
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
    session: {
      expiresIn: SESSION_SECONDS,
      // Set by the session hook below, never from a request body.
      additionalFields: {
        signedInWith: { type: "string", required: false, input: false },
      },
    },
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
      // Adding a passkey needs a signed-in session (the plugin's default):
      // passkey-first sign-up for candidates comes with the sign-in UI.
      passkey({
        rpID,
        rpName: APP_NAME,
        origin,
        authenticatorSelection: {
          residentKey: "preferred",
          userVerification: "required",
        },
        registration: {
          afterVerification: ({ verification }) =>
            refuseUnverifiedPasskey(
              verification.registrationInfo?.userVerified ?? false,
            ),
        },
        authentication: {
          afterVerification: ({ verification }) =>
            refuseUnverifiedPasskey(
              verification.authenticationInfo.userVerified,
            ),
        },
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
          before: async (session, context) => {
            const signedInWith = signInMethodFor(context?.path);
            const user = await userById(session.userId);
            if (!user || !hasAdminEmail(user)) {
              return { data: { ...session, signedInWith } };
            }
            return {
              data: {
                ...session,
                signedInWith,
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
      // The 12-hour rule follows the email, whichever way the admin signed
      // in; admin access also needs the passkey.
      const admin = hasAdminEmail(result.user);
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
      const passkeySession = session.signedInWith === "passkey";
      return {
        user: {
          id: user.id,
          email: user.email,
          name: user.name,
          isAdmin: admin && passkeySession,
          adminNeedsPasskey: admin && !passkeySession,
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
