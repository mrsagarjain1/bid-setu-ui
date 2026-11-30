import { clerkMiddleware } from "@clerk/nextjs/server";
import type { NextFetchEvent, NextRequest } from "next/server";
import { isApiRoute, isPublicPage, signInRequiredResponse } from "@/lib/access-rules";
import { carryOnInsteadOfSameAddressRewrite } from "@/lib/middleware-rewrite";

/**
 * Runs before every page and every call to the UI's server routes (Next.js 16 calls this file proxy.ts;
 * it is the old middleware). Clerk reads the session here.
 *
 * - The landing page and the sign-in and sign-up pages are open to everyone.
 * - A page for a visitor who is not signed in redirects to the sign-in page, and comes back afterwards.
 * - A server route (/api/...) answers 401 with the UI's usual JSON error, because a redirect is no use to fetch().
 *
 * The routes check for a session again themselves (src/lib/require-sign-in.ts).
 */
const gate = clerkMiddleware(async (auth, request) => {
  const { pathname } = request.nextUrl;
  if (isPublicPage(pathname)) return;

  const { isAuthenticated, redirectToSignIn } = await auth();
  if (isAuthenticated) return;

  if (isApiRoute(pathname)) return signInRequiredResponse();
  return redirectToSignIn();
});

export default async function proxy(request: NextRequest, event: NextFetchEvent) {
  const response = await gate(request, event);
  // See src/lib/middleware-rewrite.ts: without this the pages never load on 127.0.0.1.
  if (response) carryOnInsteadOfSameAddressRewrite(request.url, response);
  return response;
}

export const config = {
  matcher: [
    // Skip Next.js internals and static files, unless they are found in the search params.
    "/((?!_next|[^?]*\\.(?:html?|css|js(?!on)|jpe?g|webp|png|gif|svg|ttf|woff2?|ico|csv|docx?|xlsx?|zip|webmanifest)).*)",
    // Always run for the server routes.
    "/(api|trpc)(.*)",
  ],
};
