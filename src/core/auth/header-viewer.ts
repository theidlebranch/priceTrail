import {
  reviewSessionFromAuthResult,
  reviewerId,
} from "@/core/auth/review-access";

export type HeaderAuthSession = {
  user?: { email?: string | null; name?: string | null } | null;
  reviewer?: { provider?: string; accountId?: string } | null;
} | null;

export type HeaderViewer =
  | { role: "guest" }
  | { role: "member"; label: string }
  | { role: "reviewer"; label: string };

export function homeHref(role: HeaderViewer["role"]): "/" | "/following" {
  return role === "guest" ? "/" : "/following";
}

export function visitorHomePath(input: {
  secretConfigured: boolean;
  session: HeaderAuthSession;
}): "/" | "/following" {
  return homeHref(
    headerViewer({
      secretConfigured: input.secretConfigured,
      session: input.session,
      allowlist: new Set(),
    }).role,
  );
}

export function headerViewer(input: {
  secretConfigured: boolean;
  session: HeaderAuthSession;
  allowlist: ReadonlySet<string>;
}): HeaderViewer {
  if (!input.secretConfigured || input.session == null) {
    return { role: "guest" };
  }

  let account;
  try {
    account = reviewSessionFromAuthResult(input.session);
  } catch {
    return { role: "guest" };
  }
  if (account == null) {
    return { role: "guest" };
  }

  const label = accountDisplayLabel(input.session);
  if (!input.allowlist.has(reviewerId(account.provider, account.accountId))) {
    return { role: "member", label };
  }

  return { role: "reviewer", label };
}

export function signedInAccountId(session: HeaderAuthSession): string | null {
  try {
    const account = reviewSessionFromAuthResult(session);
    if (account == null) {
      return null;
    }
    return reviewerId(account.provider, account.accountId);
  } catch {
    return null;
  }
}

export function accountDisplayLabel(session: HeaderAuthSession): string {
  const email = session?.user?.email?.trim() ?? "";
  if (email.length > 0) {
    return email;
  }
  const name = session?.user?.name?.trim() ?? "";
  if (name.length > 0) {
    return name;
  }
  return "Signed in";
}
