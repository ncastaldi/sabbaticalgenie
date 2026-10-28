"use client";

import { useActionState, useEffect, useRef } from "react";

import { requestSignInLink, type SignInState } from "./actions";

// Plain Tailwind until the design tokens are wired in (#12). The focus ring
// already follows the design system's shape: solid 2px, 2px offset.
const focusRing =
  "focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-zinc-900 dark:focus-visible:outline-zinc-100";

export function SignInForm() {
  const [state, formAction, pending] = useActionState<SignInState, FormData>(
    requestSignInLink,
    { status: "idle" },
  );

  if (state.status === "sent") return <SentNotice email={state.email} />;

  const error =
    state.status === "invalid"
      ? "Enter a valid email address."
      : state.status === "failed"
        ? "The sign-in link could not be sent. Try again in a few minutes."
        : null;

  return (
    <form action={formAction} className="flex flex-col gap-4">
      <div className="flex flex-col gap-2">
        <label htmlFor="email" className="font-medium">
          Email
        </label>
        <input
          id="email"
          name="email"
          type="email"
          autoComplete="email"
          required
          aria-invalid={state.status === "invalid" || undefined}
          aria-describedby={error ? "email-error" : undefined}
          className={`rounded-md border border-zinc-300 px-3 py-2 dark:border-zinc-700 ${focusRing}`}
        />
        {error && (
          <p
            id="email-error"
            role="alert"
            className="text-sm text-red-700 dark:text-red-400"
          >
            {error}
          </p>
        )}
      </div>
      <button
        type="submit"
        disabled={pending}
        className={`self-start rounded-md bg-zinc-900 px-4 py-2 font-medium text-white disabled:opacity-60 dark:bg-zinc-100 dark:text-zinc-900 ${focusRing}`}
      >
        {pending ? "Sending…" : "Send sign-in link"}
      </button>
    </form>
  );
}

/**
 * Replaces the form once the link is sent. The button that had focus is gone,
 * so focus moves to this heading: keyboard and screen-reader users land on
 * the confirmation instead of on nothing.
 */
function SentNotice({ email }: { email: string }) {
  const heading = useRef<HTMLHeadingElement>(null);
  useEffect(() => heading.current?.focus(), []);

  return (
    <section className="flex flex-col gap-3">
      <h2
        ref={heading}
        tabIndex={-1}
        className={`text-2xl font-semibold ${focusRing}`}
      >
        Check your email
      </h2>
      <p className="text-zinc-600 dark:text-zinc-400">
        A sign-in link is on its way to {email}. It works for 5 minutes.
      </p>
    </section>
  );
}
