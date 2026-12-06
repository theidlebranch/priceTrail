import type { Metadata } from "next";
import { connection } from "next/server";
import { Suspense } from "react";
import { SignInChoicesSkeleton } from "@/components/page-skeletons";
import { SignInProviderButton } from "@/components/sign-in-provider-button";
import { buttonVariants } from "@/components/ui/button";
import {
  configuredReviewProviders,
  reviewAuthSecretConfigured,
} from "@/core/auth/review-access";
import { accountDisplayLabel, signedInAccountId } from "@/core/auth/header-viewer";
import { readAuthSession } from "@/server/auth/read-auth-session";
import { signInAccount, signOutAccount } from "@/server/auth/sign-in-reviewer";

export const metadata: Metadata = {
  title: "Sign in · PriceTrail",
};

export default function SignInPage() {
  return (
    <section className="mx-auto max-w-7xl px-4 py-12 sm:px-6 lg:px-10">
      <h1 className="text-page-title font-semibold tracking-tight">Sign in</h1>
      <p className="mt-3 max-w-2xl text-sm leading-6 text-muted-foreground">
        The first time you sign in with Google or GitHub, that creates your
        account.
      </p>
      <div className="mt-8">
        <Suspense fallback={<SignInChoicesSkeleton />}>
          <SignInChoices />
        </Suspense>
      </div>
    </section>
  );
}

async function SignInChoices() {
  if (!reviewAuthSecretConfigured(process.env)) {
    return (
      <p className="text-sm text-muted-foreground">
        Sign-in is not configured.
      </p>
    );
  }

  // Auth.js opens the cookie with crypto.getRandomValues(). connection()
  // waits for the real request so Next.js does not prerender that call.
  // The choices sit inside Suspense, so the fallback stays in the shell.
  await connection();
  const session = await readAuthSession();
  const accountId = signedInAccountId(session);
  if (accountId !== null) {
    return (
      <div className="flex flex-col items-start gap-3">
        <p className="text-sm text-foreground">
          You are signed in as {accountDisplayLabel(session)}.
        </p>
        <form action={signOutAccount}>
          <button
            type="submit"
            className={buttonVariants({ variant: "outline" })}
          >
            Sign out
          </button>
        </form>
      </div>
    );
  }

  const providers = configuredReviewProviders(process.env);
  if (providers.length === 0) {
    return (
      <p className="text-sm text-muted-foreground">
        Sign-in is not configured.
      </p>
    );
  }

  const signInFor = {
    google: signInAccount.bind(null, "google"),
    github: signInAccount.bind(null, "github"),
  };

  return (
    <div className="flex flex-col items-start gap-3">
      {providers.map((provider) => (
        <SignInProviderButton
          key={provider}
          provider={provider}
          action={signInFor[provider]}
        />
      ))}
    </div>
  );
}
