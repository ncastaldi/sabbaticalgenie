import type { Metadata } from "next";

import { SignInForm } from "./sign-in-form";

export const metadata: Metadata = {
  title: "Sign in",
  // Nothing here for a search engine to index.
  robots: { index: false },
};

export default function SignInPage() {
  return (
    <main className="mx-auto flex w-full max-w-md flex-1 flex-col justify-center gap-6 px-6 py-24">
      <h1 className="text-4xl font-semibold tracking-tight">Sign in</h1>
      <p className="text-zinc-600 dark:text-zinc-400">
        Enter your email to get a sign-in link. There is no password. If you are
        new, the link also creates your account.
      </p>
      <SignInForm />
    </main>
  );
}
