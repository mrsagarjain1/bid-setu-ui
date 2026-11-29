import { describe, expect, it } from "vitest";
import { isAllowedHost, isSameOriginPost, matchProxyRule } from "./proxy-rules";

const split = (path: string) => path.split("/");

describe("matchProxyRule", () => {
  it("passes on the public reads without the key", () => {
    expect(matchProxyRule("GET", split("tenders"))?.needsKey).toBe(false);
    expect(matchProxyRule("GET", split("tenders/tnd_2219479f94b0609b/brief"))?.needsKey).toBe(false);
    expect(matchProxyRule("GET", split("tenders/tnd_1/documents/doc_2/file"))).not.toBeNull();
    expect(matchProxyRule("GET", split("tenders/tnd_1/documents/doc_2/pages/50"))).not.toBeNull();
    expect(matchProxyRule("GET", split("tenders/tnd_1/calendar.ics"))).not.toBeNull();
  });

  it("marks the actions that spend money or change data as needing the key", () => {
    for (const path of [
      "tenders/tnd_1/ask",
      "tenders/tnd_1/brief",
      "ask",
      "search",
      "admin/ingest",
      "admin/scrape/nhidcl",
      "admin/scrape/all",
      "admin/expire-stale",
    ]) {
      expect(matchProxyRule("POST", split(path))?.needsKey, path).toBe(true);
    }
    expect(matchProxyRule("GET", split("admin/runs"))?.needsKey).toBe(true);
    expect(matchProxyRule("GET", split("admin/ingest/runs/ing_1"))?.needsKey).toBe(true);
  });

  it("refuses anything that is not listed", () => {
    expect(matchProxyRule("GET", split("openapi.json"))).toBeNull();
    expect(matchProxyRule("GET", split("docs"))).toBeNull();
    expect(matchProxyRule("DELETE", split("tenders/tnd_1"))).toBeNull();
    expect(matchProxyRule("PUT", split("tenders"))).toBeNull();
    expect(matchProxyRule("POST", split("tenders"))).toBeNull();
    expect(matchProxyRule("GET", split("admin/scrape/nhidcl"))).toBeNull();
    expect(matchProxyRule("POST", split("admin/scrape/evil"))).toBeNull();
    expect(matchProxyRule("GET", split("tenders/tnd_1/documents/doc_2/pages/abc"))).toBeNull();
  });

  it("refuses path tricks", () => {
    expect(matchProxyRule("GET", ["tenders", "..", "admin", "runs"])).toBeNull();
    expect(matchProxyRule("GET", ["tenders", "tnd_1/../../admin", "brief"])).toBeNull();
    expect(matchProxyRule("GET", ["tenders", "tnd 1", "brief"])).toBeNull();
    expect(matchProxyRule("GET", ["tenders", "tnd_1", "documents", "..", "file"])).toBeNull();
    expect(matchProxyRule("GET", ["tenders", "a".repeat(200), "brief"])).toBeNull();
    expect(matchProxyRule("GET", [])).toBeNull();
  });
});

describe("isAllowedHost", () => {
  it("accepts this PC and refuses other names", () => {
    expect(isAllowedHost("localhost:3000")).toBe(true);
    expect(isAllowedHost("127.0.0.1:3000")).toBe(true);
    expect(isAllowedHost("[::1]:3000")).toBe(true);
    expect(isAllowedHost("evil.example.com")).toBe(false);
    expect(isAllowedHost("evil.example.com:3000")).toBe(false);
    expect(isAllowedHost(null)).toBe(false);
  });

  it("accepts extra hosts that were listed on purpose", () => {
    expect(isAllowedHost("bids.example.com", ["bids.example.com"])).toBe(true);
    expect(isAllowedHost("bids.example.com:443", ["bids.example.com"])).toBe(true);
  });
});

describe("isSameOriginPost", () => {
  const base = {
    origin: "http://127.0.0.1:3000",
    host: "127.0.0.1:3000",
    secFetchSite: "same-origin",
    contentType: "application/json",
  };

  it("accepts a post from this UI", () => {
    expect(isSameOriginPost(base)).toBe(true);
    expect(isSameOriginPost({ ...base, origin: null, secFetchSite: null })).toBe(true);
  });

  it("refuses a post from another site or without a JSON body type", () => {
    expect(isSameOriginPost({ ...base, origin: "https://evil.example.com" })).toBe(false);
    expect(isSameOriginPost({ ...base, secFetchSite: "cross-site" })).toBe(false);
    expect(isSameOriginPost({ ...base, contentType: "text/plain" })).toBe(false);
    expect(isSameOriginPost({ ...base, contentType: null })).toBe(false);
    expect(isSameOriginPost({ ...base, origin: "not a url" })).toBe(false);
  });
});
