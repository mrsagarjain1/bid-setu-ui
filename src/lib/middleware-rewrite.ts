/**
 * Clerk answers "carry on" by rewriting the request to its own address. Next.js writes a loopback
 * address as "localhost" in that address, while this UI listens on 127.0.0.1 (`npm run dev` and
 * `npm start` pass -H 127.0.0.1 so nobody else on the network can reach it). Next then takes the
 * rewrite for a call to another server and forwards the request to itself again and again, so the page
 * never loads ("Failed to proxy http://localhost:3000/ ... socket hang up").
 *
 * A rewrite to the very same address means "carry on", which is what `NextResponse.next()` says. This
 * turns the first into the second, and leaves every other rewrite alone.
 *
 * Returns true when it changed the response.
 */
export function carryOnInsteadOfSameAddressRewrite(requestUrl: string | URL, response: Response): boolean {
  const rewrite = response.headers.get("x-middleware-rewrite");
  if (!rewrite) return false;

  let target: URL;
  let current: URL;
  try {
    target = new URL(rewrite);
    current = new URL(requestUrl);
  } catch {
    return false;
  }
  const sameAddress =
    target.origin === current.origin && target.pathname === current.pathname && target.search === current.search;
  if (!sameAddress) return false;

  response.headers.delete("x-middleware-rewrite");
  response.headers.set("x-middleware-next", "1");
  return true;
}
