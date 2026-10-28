"use server";

import { headers } from "next/headers";

import { signInRequestSchema } from "@/lib/sign-in";
import { auth } from "@/server/auth";

export type SignInState =
  | { status: "idle" }
  | { status: "invalid" }
  | { status: "failed" }
  | { status: "sent"; email: string };

/**
 * Emails a sign-in link. The answer is the same whether or not an account
 * exists, since the link creates one on first use (ADR-019).
 */
export async function requestSignInLink(
  _previous: SignInState,
  formData: FormData,
): Promise<SignInState> {
  const parsed = signInRequestSchema.safeParse({
    email: formData.get("email"),
  });
  if (!parsed.success) return { status: "invalid" };

  try {
    await auth().requestMagicLink({
      email: parsed.data.email,
      callbackURL: "/",
      headers: await headers(),
    });
  } catch (error) {
    console.error("[auth] Sign-in link request failed", error);
    return { status: "failed" };
  }
  return { status: "sent", email: parsed.data.email };
}
