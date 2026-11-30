import { describe, expect, it } from "vitest";
import { carryOnInsteadOfSameAddressRewrite } from "@/lib/middleware-rewrite";

function responseWithRewrite(rewrite?: string): Response {
  const headers = new Headers({ "x-middleware-override-headers": "x-clerk-auth-status" });
  if (rewrite) headers.set("x-middleware-rewrite", rewrite);
  return new Response(null, { headers });
}

describe("carryOnInsteadOfSameAddressRewrite", () => {
  it("turns a rewrite to the request's own address into carry on", () => {
    const response = responseWithRewrite("http://localhost:3000/dashboard?tab=brief");
    const changed = carryOnInsteadOfSameAddressRewrite("http://localhost:3000/dashboard?tab=brief", response);
    expect(changed).toBe(true);
    expect(response.headers.has("x-middleware-rewrite")).toBe(false);
    expect(response.headers.get("x-middleware-next")).toBe("1");
  });

  it("keeps the headers that carry Clerk's session to the page", () => {
    const response = responseWithRewrite("http://localhost:3000/");
    carryOnInsteadOfSameAddressRewrite("http://localhost:3000/", response);
    expect(response.headers.get("x-middleware-override-headers")).toBe("x-clerk-auth-status");
  });

  it("leaves a rewrite to another page alone", () => {
    const response = responseWithRewrite("http://localhost:3000/clerk_1700000000000");
    expect(carryOnInsteadOfSameAddressRewrite("http://localhost:3000/dashboard", response)).toBe(false);
    expect(response.headers.get("x-middleware-rewrite")).toBe("http://localhost:3000/clerk_1700000000000");
    expect(response.headers.has("x-middleware-next")).toBe(false);
  });

  it("leaves a rewrite with a different query alone", () => {
    const response = responseWithRewrite("http://localhost:3000/tenders?page=2");
    expect(carryOnInsteadOfSameAddressRewrite("http://localhost:3000/tenders?page=1", response)).toBe(false);
  });

  it("leaves a rewrite to another server alone", () => {
    const response = responseWithRewrite("https://example.com/dashboard");
    expect(carryOnInsteadOfSameAddressRewrite("http://localhost:3000/dashboard", response)).toBe(false);
    expect(response.headers.has("x-middleware-next")).toBe(false);
  });

  it("does nothing when there is no rewrite, and does not throw on a rewrite it cannot read", () => {
    expect(carryOnInsteadOfSameAddressRewrite("http://localhost:3000/", responseWithRewrite())).toBe(false);
    expect(carryOnInsteadOfSameAddressRewrite("http://localhost:3000/", responseWithRewrite("/not-absolute"))).toBe(false);
  });
});
