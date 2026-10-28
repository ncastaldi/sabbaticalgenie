import { getDb } from "@/db/client";
import { getAuthEnv, type AuthEnv } from "@/lib/env";
import {
  createBetterAuth,
  type Auth,
  type MagicLinkSender,
} from "@/server/adapters/auth";

const printToConsole: MagicLinkSender = async ({ email, url }) => {
  console.info(`[auth] Magic link for ${email}: ${url}`);
};

const refuseToSend: MagicLinkSender = async () => {
  throw new Error(
    "No email provider is configured, so magic links cannot be sent in production.",
  );
};

/**
 * No email provider is chosen yet (CLAUDE.md, open question 3), so magic
 * links are printed to the server console (ADR-019): always in development,
 * and from a production build only when MAGIC_LINK_DELIVERY=console says so,
 * as the end-to-end tests do. Real production never sets it, and printing
 * there would put working sign-in links in the logs, so sending fails
 * instead: choosing the email provider is a launch blocker.
 */
function magicLinkSender(env: AuthEnv): MagicLinkSender {
  if (
    env.MAGIC_LINK_DELIVERY === "console" ||
    process.env.NODE_ENV !== "production"
  ) {
    return printToConsole;
  }
  return refuseToSend;
}

let instance: Auth | undefined;

/** The app's auth, wired to Postgres and the auth environment. */
export function auth(): Auth {
  if (!instance) {
    const env = getAuthEnv();
    instance = createBetterAuth({
      db: getDb(),
      secret: env.BETTER_AUTH_SECRET,
      baseURL: env.BETTER_AUTH_URL,
      adminEmails: env.ADMIN_EMAILS,
      sendMagicLink: magicLinkSender(env),
    });
  }
  return instance;
}
