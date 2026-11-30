import type { NextRequest } from "next/server";
import { isAllowedHost, isSameOriginPost, matchProxyRule } from "@/lib/proxy-rules";
import { requireSignedIn } from "@/lib/require-sign-in";

/**
 * Passes browser calls on to the bid-setu API and adds the admin key where the API needs it.
 * The key lives only in this server's environment (BID_SETU_API_KEY) and is never sent to the browser.
 * Only a signed-in user (Clerk) gets an answer: without a session no call is passed on and no key is added.
 */

export const dynamic = "force-dynamic";
export const runtime = "nodejs";

const MAX_BODY_CHARS = 64_000;
/** Below the 300 s limit that Node's fetch puts on waiting for a reply. */
const TIMEOUT_MS = 290_000;

const REQUEST_HEADERS_TO_PASS = ["accept", "range", "if-none-match", "if-modified-since"];
const RESPONSE_HEADERS_TO_PASS = [
  "content-type",
  "content-length",
  "content-range",
  "accept-ranges",
  "content-disposition",
  "etag",
  "last-modified",
];

function errorResponse(status: number, code: string, message: string): Response {
  return Response.json(
    { error: { code, message, details: {} } },
    { status, headers: { "cache-control": "no-store" } },
  );
}

function extraHosts(): string[] {
  return (process.env.BID_SETU_UI_ALLOWED_HOSTS ?? "")
    .split(",")
    .map((host) => host.trim().toLowerCase())
    .filter(Boolean);
}

async function handle(
  request: NextRequest,
  context: { params: Promise<{ path: string[] }> },
): Promise<Response> {
  const { path } = await context.params;

  if (!isAllowedHost(request.headers.get("host"), extraHosts())) {
    return errorResponse(403, "forbidden_host", "This UI only answers on localhost.");
  }
  // Before anything else, so a visitor who is not signed in learns nothing, not even which paths exist.
  const notSignedIn = await requireSignedIn();
  if (notSignedIn) return notSignedIn;

  const rule = matchProxyRule(request.method, path);
  if (!rule) {
    return errorResponse(404, "not_found", "No such endpoint.");
  }

  let body: string | undefined;
  if (rule.method === "POST") {
    const allowed = isSameOriginPost({
      origin: request.headers.get("origin"),
      host: request.headers.get("host"),
      secFetchSite: request.headers.get("sec-fetch-site"),
      contentType: request.headers.get("content-type"),
    });
    if (!allowed) {
      return errorResponse(403, "forbidden_origin", "This action can only be started from the bid-setu UI.");
    }
    body = await request.text();
    if (body.length > MAX_BODY_CHARS) {
      return errorResponse(413, "body_too_large", "The request is too large.");
    }
  }

  const apiKey = process.env.BID_SETU_API_KEY?.trim();
  if (rule.needsKey && !apiKey) {
    return errorResponse(
      401,
      "key_not_configured",
      "The UI has no API key. Set BID_SETU_API_KEY in .env.local (the ADMIN_API_KEY of bid-setu) and restart the UI.",
    );
  }

  const base = (process.env.BID_SETU_API_URL ?? "http://127.0.0.1:8000").replace(/\/+$/, "");
  const url = `${base}/api/v1/${path.map(encodeURIComponent).join("/")}${request.nextUrl.search}`;

  const headers = new Headers({ "accept-encoding": "identity" });
  for (const name of REQUEST_HEADERS_TO_PASS) {
    const value = request.headers.get(name);
    if (value) headers.set(name, value);
  }
  if (body !== undefined) headers.set("content-type", "application/json");
  if (rule.needsKey && apiKey) headers.set("x-api-key", apiKey);

  let upstream: Response;
  try {
    upstream = await fetch(url, {
      method: request.method,
      headers,
      body,
      cache: "no-store",
      redirect: "manual",
      signal: AbortSignal.timeout(TIMEOUT_MS),
    });
  } catch (error) {
    const timedOut = error instanceof Error && error.name === "TimeoutError";
    return errorResponse(
      502,
      timedOut ? "api_timeout" : "api_unreachable",
      timedOut
        ? "The bid-setu API took too long to answer."
        : `Cannot reach the bid-setu API at ${base}. Start it with: uv run bid-setu-api`,
    );
  }

  const responseHeaders = new Headers();
  for (const name of RESPONSE_HEADERS_TO_PASS) {
    const value = upstream.headers.get(name);
    if (value) responseHeaders.set(name, value);
  }
  const isFile = path[path.length - 1] === "file" || path[path.length - 1] === "calendar.ics";
  if (!isFile) responseHeaders.set("cache-control", "no-store");

  return new Response(upstream.body, { status: upstream.status, headers: responseHeaders });
}

export const GET = handle;
export const POST = handle;
