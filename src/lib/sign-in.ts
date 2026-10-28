import { z } from "zod";

/**
 * A request for a magic sign-in link (ADR-019): an email address and nothing
 * else, since there is no password and no separate sign-up.
 */
export const signInRequestSchema = z.object({
  // Trim before checking: a pasted address often carries a stray space.
  email: z.string().trim().toLowerCase().pipe(z.email()),
});

export type SignInRequest = z.infer<typeof signInRequestSchema>;
