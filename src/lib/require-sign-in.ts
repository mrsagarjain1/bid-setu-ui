import { auth } from "@clerk/nextjs/server";
import { signInRequiredResponse } from "@/lib/access-rules";

/**
 * Call this first in every server route. It returns null when a user is signed in, and otherwise the
 * 401 answer to send back.
 *
 * The check lives in each route as well as in src/proxy.ts on purpose: a route keeps refusing signed-out
 * calls even if the gate in front of it is changed or skipped.
 */
export async function requireSignedIn(): Promise<Response | null> {
  const { isAuthenticated } = await auth();
  return isAuthenticated ? null : signInRequiredResponse();
}
