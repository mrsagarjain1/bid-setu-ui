/**
 * Who may open what.
 *
 * A signed-in user may open everything. A visitor who is not signed in may open only the landing page
 * and Clerk's own sign-in and sign-up pages. Every other page, and every call to the UI's own server
 * routes under /api, needs a session.
 */

/** Pages a visitor who is not signed in may open, besides the landing page "/". */
const PUBLIC_PAGE_ROOTS = ["/sign-in", "/sign-up"] as const;

/** True for the landing page and the sign-in and sign-up pages (including Clerk's sub-steps of them). */
export function isPublicPage(pathname: string): boolean {
  if (pathname === "/") return true;
  return PUBLIC_PAGE_ROOTS.some((root) => pathname === root || pathname.startsWith(`${root}/`));
}

/** True for the UI's own server routes. These answer with JSON, so they never redirect to a page. */
export function isApiRoute(pathname: string): boolean {
  return pathname === "/api" || pathname.startsWith("/api/");
}

/**
 * The answer for a call that comes without a signed-in user. It has the same JSON shape as every
 * other error of the pass-through, so the UI shows its message like any other.
 */
export function signInRequiredResponse(): Response {
  return Response.json(
    {
      error: {
        code: "sign_in_required",
        message: "You are signed out. Reload the page to sign in again.",
        details: {},
      },
    },
    { status: 401, headers: { "cache-control": "no-store" } },
  );
}
