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

let cached: ServerEnv | undefined;

export function getServerEnv(): ServerEnv {
  if (!cached) {
    const parsed = serverEnvSchema.safeParse(process.env);
    if (!parsed.success) {
      throw new Error(
        `Invalid server environment:\n${z.prettifyError(parsed.error)}`,
      );
    }
    cached = parsed.data;
  }
  return cached;
}
