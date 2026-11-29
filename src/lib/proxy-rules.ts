/**
 * Which bid-setu API calls the UI's server route may pass on, and who may ask for them.
 *
 * The browser never holds the admin key. It calls /api/bid/<path>, and the route in
 * app/api/bid/[...path]/route.ts adds the key for the calls that need it. Only the calls listed here
 * are passed on, so the route cannot be used to reach anything else on the API.
 */

export type ProxyMethod = "GET" | "POST";

export interface ProxyRule {
  method: ProxyMethod;
  /** Path after /api/v1, split on "/". ":id" is one safe id, ":n" a page number, ":source" a portal. */
  pattern: string[];
  /** True when the API wants the X-API-Key header (the key is added on the server). */
  needsKey: boolean;
}

const SAFE_SEGMENT = /^[A-Za-z0-9_.-]{1,128}$/;
const PAGE_NUMBER = /^[0-9]{1,5}$/;
const SOURCES = new Set(["nhidcl", "pmgsy", "nhai", "morth", "all"]);

function rule(method: ProxyMethod, path: string, needsKey = false): ProxyRule {
  return { method, pattern: path.split("/"), needsKey };
}

export const PROXY_RULES: readonly ProxyRule[] = [
  // Public reads
  rule("GET", "health"),
  rule("GET", "tenders"),
  rule("GET", "tenders/:id"),
  rule("GET", "tenders/:id/documents"),
  rule("GET", "tenders/:id/documents/:id/file"),
  rule("GET", "tenders/:id/documents/:id/pages/:n"),
  rule("GET", "tenders/:id/brief"),
  rule("GET", "tenders/:id/timeline"),
  rule("GET", "tenders/:id/calendar.ics"),
  rule("GET", "filters"),
  rule("GET", "categories"),
  rule("GET", "stats"),
  rule("GET", "sources"),
  // Reads that need the key
  rule("GET", "admin/runs", true),
  rule("GET", "admin/ingest/runs", true),
  rule("GET", "admin/ingest/runs/:id", true),
  // Actions that spend money or change data (all need the key)
  rule("POST", "tenders/:id/ask", true),
  rule("POST", "tenders/:id/brief", true),
  rule("POST", "ask", true),
  rule("POST", "search", true),
  rule("POST", "admin/ingest", true),
  rule("POST", "admin/scrape/:source", true),
  rule("POST", "admin/expire-stale", true),
];

function segmentMatches(token: string, segment: string): boolean {
  if (segment === "." || segment === "..") return false;
  switch (token) {
    case ":id":
      return SAFE_SEGMENT.test(segment);
    case ":n":
      return PAGE_NUMBER.test(segment);
    case ":source":
      return SOURCES.has(segment);
    default:
      return token === segment;
  }
}

/** The rule for this call, or null when the call must not be passed on. */
export function matchProxyRule(method: string, segments: string[]): ProxyRule | null {
  const upper = method.toUpperCase();
  return (
    PROXY_RULES.find(
      (candidate) =>
        candidate.method === upper &&
        candidate.pattern.length === segments.length &&
        candidate.pattern.every((token, index) => segmentMatches(token, segments[index])),
    ) ?? null
  );
}

const LOCAL_HOSTS = new Set(["localhost", "127.0.0.1", "[::1]"]);

/**
 * Only answer when the page was opened on this PC (localhost, 127.0.0.1) or on a host that is listed
 * in BID_SETU_UI_ALLOWED_HOSTS. This blocks a web page that points its own domain at 127.0.0.1.
 */
export function isAllowedHost(hostHeader: string | null, extraHosts: readonly string[] = []): boolean {
  if (!hostHeader) return false;
  const host = hostHeader.trim().toLowerCase().replace(/:\d+$/, "");
  return LOCAL_HOSTS.has(host) || extraHosts.includes(host);
}

/**
 * A POST may only come from this UI itself. A page on another site must not be able to start a
 * brief or a question that spends money.
 */
export function isSameOriginPost(headers: {
  origin: string | null;
  host: string | null;
  secFetchSite: string | null;
  contentType: string | null;
}): boolean {
  if (!headers.contentType?.toLowerCase().startsWith("application/json")) return false;
  if (headers.secFetchSite && !["same-origin", "none"].includes(headers.secFetchSite)) return false;
  if (!headers.origin) return true;
  try {
    return new URL(headers.origin).host === headers.host;
  } catch {
    return false;
  }
}
