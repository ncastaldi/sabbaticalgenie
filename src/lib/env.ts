import { z } from "zod";

/**
 * Server-side environment, validated once on first use rather than at import
 * time, so `next build` (which never touches the database) does not need a
 * DATABASE_URL. Never import this from a client component: none of these
 * values belong in the browser.
 */
const serverEnvSchema = z.object({
  DATABASE_URL: z.url({ protocol: /^postgres(ql)?$/ }),
  FLIPT_URL: z.url().default("http://localhost:8080"),
});

export type ServerEnv = z.infer<typeof serverEnvSchema>;

/**
 * Auth's environment (ADR-019), kept apart from the server environment so the
 * health check and anything else that never signs anyone in can start
 * without auth secrets.
 */
const authEnvSchema = z.object({
  // Signs session cookies and tokens. Generate with: openssl rand -hex 32
  BETTER_AUTH_SECRET: z.string().min(32),
  // The public origin, which magic links and passkeys are bound to.
  BETTER_AUTH_URL: z.url({ protocol: /^https?$/ }),
  // Comma-separated. Compared lowercased, since email addresses are matched
  // case-insensitively in practice and a capital in the list must not lock
  // an admin out.
  ADMIN_EMAILS: z
    .string()
    .default("")
    .transform((list) =>
      list
        .split(",")
        .map((email) => email.trim().toLowerCase())
        .filter((email) => email !== ""),
    )
    .pipe(z.array(z.email())),
  // How magic links are delivered while no email provider is chosen. Only
  // needed to print them from a production build, as the end-to-end tests
  // do; development prints them without it. Never set in production.
  MAGIC_LINK_DELIVERY: z.enum(["console"]).optional(),
});

export type AuthEnv = z.infer<typeof authEnvSchema>;

type EnvSource = Record<string, string | undefined>;

function parseEnv<T extends z.ZodType>(
  schema: T,
  label: string,
  source: EnvSource,
): z.infer<T> {
  const parsed = schema.safeParse(source);
  if (!parsed.success) {
    throw new Error(`Invalid ${label}:\n${z.prettifyError(parsed.error)}`);
  }
  return parsed.data;
}

let cached: ServerEnv | undefined;

export function getServerEnv(): ServerEnv {
  cached ??= parseEnv(serverEnvSchema, "server environment", process.env);
  return cached;
}

/** Parses auth's environment from `source`; exported for tests. */
export function parseAuthEnv(source: EnvSource): AuthEnv {
  return parseEnv(authEnvSchema, "auth environment", source);
}

let cachedAuth: AuthEnv | undefined;

export function getAuthEnv(): AuthEnv {
  cachedAuth ??= parseAuthEnv(process.env);
  return cachedAuth;
}
