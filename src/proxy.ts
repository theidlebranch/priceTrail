import { NextResponse, type NextRequest } from "next/server";
import { assertPublicSlug } from "@/app/models/model-list-entries";
import { parseOfficialCandidateId, parseReviewItemId } from "@/app/review/review-list";
import { parseSourceId } from "@/app/review/source-health";
import { visitorHomePath } from "@/core/auth/header-viewer";
import {
  paintCookieSyncAction,
  SIGNED_IN_PAINT_COOKIE_NAME,
  SIGNED_IN_PAINT_COOKIE_VALUE,
} from "@/core/auth/signed-in-paint-cookie";
import {
  isProtectedReviewPath,
  parseReviewerAllowlist,
  reviewAuthSecretConfigured,
  reviewHttpResult,
  reviewLock,
  type ReviewHttpResult,
} from "@/core/auth/review-access";
import { createDb } from "@/server/db/client";
import { hasTrackedModel } from "@/server/db/repositories/model-detail";
import { hasOfficialCandidate } from "@/server/db/repositories/official-candidates";
import { hasReviewItem } from "@/server/db/repositories/review-queue";
import { hasSignalSource } from "@/server/db/repositories/litellm-signals";
import { hasSource } from "@/server/db/repositories/source-health";
import { parseDatabaseEnv } from "@/server/env";

/**
 * Three checks run before a page shell starts.
 *
 * A signed-in visit to `/` goes to `/following`. The marketing page
 * stays a static shell, so this redirect cannot wait until the page
 * reads the cookie. A missing AUTH_SECRET does not load the login
 * library. A cookie with no account id stays on `/`.
 *
 * Unknown models must answer 404. With cache components on, the shell is
 * already sent as HTTP 200, so notFound() inside the loader cannot change
 * the status. This check is one slug lookup. The price read stays in the page.
 *
 * /review must answer before that shell too. A missing AUTH_SECRET is a
 * 403 and does not load the login library, so a review secret cannot take
 * down /models. When the secret is set, a signed-out visitor is redirected
 * to /review/sign-in. Any other account, including an empty allowlist, is
 * a 403, except source health and signal history: a signed-in account
 * may read /review/sources and /review/signals, including one history id.
 * The login library is imported only for a locked /review path.
 *
 * The pathname keeps percent-encoding. The page receives decoded
 * params, so this lookup decodes each segment once before it checks
 * the slug or reads the database. A bad slug still throws. A database
 * error still throws. Neither becomes a 404. A tracked model with no
 * price continues to the page.
 *
 * A missing review item answers 404 only after the reviewer is allowed
 * in. A missing source or signal history page answers 404 only after
 * the visitor is signed in. A guest is sent to sign-in first, so they
 * do not learn whether the id exists. An id that is not a whole number
 * throws. /review itself is not an item lookup,
 * /review/sources is not a source lookup, and /review/signals is not
 * a signal lookup, and /review/candidates is not a candidate lookup.
 *
 * Every page response also syncs price-trail-signed-in with the httpOnly
 * session cookie so the header Suspense fallback can show the rail before
 * Auth.js finishes. That check uses cookie names only.
 */
export async function proxy(request: NextRequest) {
  const response = await routeRequest(request);
  return applySignedInPaintCookie(request, response);
}

async function routeRequest(request: NextRequest): Promise<NextResponse> {
  if (request.nextUrl.pathname === "/") {
    return signedInHomeResponse(request);
  }

  if (isProtectedReviewPath(request.nextUrl.pathname)) {
    const denied = await protectReview(request);
    if (denied !== null) {
      return denied;
    }
    return missingReviewRecordResponse(request);
  }

  const slugs = modelSlugs(request.nextUrl.pathname);
  if (slugs === null) {
    return NextResponse.next();
  }

  assertPublicSlug(slugs.labSlug, "lab");
  assertPublicSlug(slugs.modelSlug, "model");

  const { databaseUrl } = parseDatabaseEnv(process.env);
  const { db, close } = createDb(databaseUrl);

  try {
    const tracked = await hasTrackedModel(db, slugs.labSlug, slugs.modelSlug);
    if (!tracked) {
      return notFoundResponse();
    }
  } finally {
    await close();
  }

  return NextResponse.next();
}

export const config = {
  matcher: [
    "/((?!api/|_next/static|_next/image|favicon.ico|icon.png|mark/).*)",
  ],
};

function applySignedInPaintCookie(
  request: NextRequest,
  response: NextResponse,
): NextResponse {
  const action = paintCookieSyncAction(request.headers.get("cookie") ?? "");
  const secure = request.nextUrl.protocol === "https:";
  if (action === "set") {
    response.cookies.set(SIGNED_IN_PAINT_COOKIE_NAME, SIGNED_IN_PAINT_COOKIE_VALUE, {
      httpOnly: false,
      sameSite: "lax",
      path: "/",
      secure,
    });
  } else if (action === "clear") {
    response.cookies.set(SIGNED_IN_PAINT_COOKIE_NAME, "", {
      httpOnly: false,
      sameSite: "lax",
      path: "/",
      secure,
      maxAge: 0,
    });
  }
  return response;
}

/**
 * Send a member or a reviewer to Following before `/` renders.
 *
 * A guest, including a missing secret and a cookie with no account id,
 * continues to the marketing page. The login library stays unloaded
 * until the secret is set.
 */
async function signedInHomeResponse(request: NextRequest): Promise<NextResponse> {
  if (!reviewAuthSecretConfigured(process.env)) {
    return NextResponse.next();
  }

  const { auth } = await import("@/server/auth/auth");
  const session = await auth();
  const home = visitorHomePath({ secretConfigured: true, session });
  if (home === "/") {
    return NextResponse.next();
  }

  const url = request.nextUrl.clone();
  url.pathname = home;
  url.search = "";
  return NextResponse.redirect(url);
}

async function protectReview(request: NextRequest): Promise<NextResponse | null> {
  const secretConfigured = reviewAuthSecretConfigured(process.env);
  if (!secretConfigured) {
    return reviewTextResponse(reviewHttpResult("not-configured"));
  }

  const { readReviewSession } = await import("@/server/auth/review-session");
  const session = await readReviewSession();
  const lock = reviewLock({
    pathname: request.nextUrl.pathname,
    secretConfigured: true,
    session,
    allowlist: parseReviewerAllowlist(process.env.REVIEWER_ALLOWLIST),
  });
  const result = reviewHttpResult(lock);
  if (result.type === "next") {
    return null;
  }
  if (result.type === "redirect") {
    const url = request.nextUrl.clone();
    url.pathname = result.pathname;
    url.search = "";
    return NextResponse.redirect(url);
  }
  return reviewTextResponse(result);
}

async function missingReviewRecordResponse(request: NextRequest): Promise<NextResponse> {
  const pathname = request.nextUrl.pathname;
  const itemId = reviewItemId(pathname);
  if (itemId !== null) {
    return missingWhenAbsent((db) => hasReviewItem(db, itemId));
  }

  const sourceId = reviewSourceId(pathname);
  if (sourceId !== null) {
    return missingWhenAbsent((db) => hasSource(db, sourceId));
  }

  const signalId = reviewSignalId(pathname);
  if (signalId !== null) {
    return missingWhenAbsent((db) => hasSignalSource(db, signalId));
  }

  const candidateId = reviewCandidateId(pathname);
  if (candidateId !== null) {
    return missingWhenAbsent((db) => hasOfficialCandidate(db, candidateId));
  }

  return NextResponse.next();
}

async function missingWhenAbsent(
  present: (db: ReturnType<typeof createDb>["db"]) => Promise<boolean>,
): Promise<NextResponse> {
  const { databaseUrl } = parseDatabaseEnv(process.env);
  const { db, close } = createDb(databaseUrl);

  try {
    if (!(await present(db))) {
      return notFoundResponse();
    }
  } finally {
    await close();
  }

  return NextResponse.next();
}

function notFoundResponse(): NextResponse {
  return new NextResponse("This page could not be found.", {
    status: 404,
    headers: {
      "content-type": "text/plain; charset=utf-8",
      "cache-control": "no-store",
    },
  });
}

function reviewTextResponse(result: ReviewHttpResult) {
  if (result.type !== "text") {
    throw new Error("Review text response was given a redirect.");
  }
  return new NextResponse(result.body, {
    status: result.status,
    headers: {
      "content-type": "text/plain; charset=utf-8",
      "cache-control": "no-store",
    },
  });
}

/**
 * /review/items/<id>, or null when this locked path is not an item.
 * The id check throws. A trailing slash is the same item.
 */
export function reviewItemId(pathname: string): number | null {
  return reviewPathId(pathname, "items", parseReviewItemId, "Review item id");
}

/**
 * /review/sources/<id>, or null when this locked path is not one source.
 * /review/sources itself is the list, so it is null. A bad id throws.
 */
export function reviewSourceId(pathname: string): number | null {
  return reviewPathId(pathname, "sources", parseSourceId, "Source id");
}

/**
 * /review/signals/<id>, or null when this locked path is not one signal.
 * /review/signals itself is the list, so it is null. A bad id throws.
 */
export function reviewSignalId(pathname: string): number | null {
  return reviewPathId(pathname, "signals", parseSourceId, "Signal id");
}

/**
 * /review/candidates/<id>, or null when this locked path is not one card.
 * /review itself is the list, so it is null. A bad id throws.
 */
export function reviewCandidateId(pathname: string): number | null {
  return reviewPathId(pathname, "candidates", parseOfficialCandidateId, "Candidate id");
}

function reviewPathId(
  pathname: string,
  collection: "items" | "sources" | "signals" | "candidates",
  parseId: (segment: string) => number,
  label: string,
): number | null {
  const path = stripTrailingSlash(pathname);
  const parts = path.split("/");
  if (parts.length !== 4 || parts[1] !== "review" || parts[2] !== collection) {
    return null;
  }

  const segment = parts[3];
  if (segment === undefined || segment.length === 0) {
    return null;
  }

  return parseId(decodeReviewSegment(segment, label));
}

function stripTrailingSlash(pathname: string): string {
  if (pathname.length > 1 && pathname.endsWith("/")) {
    return pathname.replace(/\/+$/, "");
  }
  return pathname;
}

function decodeReviewSegment(segment: string, label: string): string {
  try {
    return decodeURIComponent(segment);
  } catch (error) {
    if (error instanceof URIError) {
      throw new Error(`${label} is not a valid encoded path segment`);
    }
    throw error;
  }
}

export function modelSlugs(pathname: string): { labSlug: string; modelSlug: string } | null {
  const parts = pathname.split("/");
  if (parts.length !== 4 || parts[1] !== "models") {
    return null;
  }

  const labSlug = parts[2];
  const modelSlug = parts[3];
  if (
    labSlug === undefined ||
    modelSlug === undefined ||
    labSlug.length === 0 ||
    modelSlug.length === 0
  ) {
    return null;
  }

  return {
    labSlug: decodeSlug(labSlug, "lab"),
    modelSlug: decodeSlug(modelSlug, "model"),
  };
}

function decodeSlug(segment: string, kind: "lab" | "model"): string {
  try {
    return decodeURIComponent(segment);
  } catch (error) {
    if (error instanceof URIError) {
      throw new Error(`${kind} slug is not a valid encoded path segment`);
    }
    throw error;
  }
}
