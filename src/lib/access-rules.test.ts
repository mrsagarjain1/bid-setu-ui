import { describe, expect, it } from "vitest";
import { isApiRoute, isPublicPage, signInRequiredResponse } from "@/lib/access-rules";

describe("isPublicPage", () => {
  it("opens the landing page and the sign-in and sign-up pages", () => {
    for (const path of ["/", "/sign-in", "/sign-up"]) {
      expect(isPublicPage(path), path).toBe(true);
    }
  });

  it("opens the steps Clerk adds under the sign-in and sign-up pages", () => {
    for (const path of ["/sign-in/", "/sign-in/factor-one", "/sign-in/sso-callback", "/sign-up/verify-email-address"]) {
      expect(isPublicPage(path), path).toBe(true);
    }
  });

  it("closes every page of the app", () => {
    const pages = [
      "/dashboard",
      "/tenders",
      "/tenders/2026_NHIDC_921000_1",
      "/ask",
      "/compare",
      "/admin",
      "/settings",
    ];
    for (const path of pages) {
      expect(isPublicPage(path), path).toBe(false);
    }
  });

  it("is not fooled by a path that only starts with the same letters", () => {
    for (const path of ["/sign-in-help", "/sign-up2", "/sign-inx/dashboard", "/signin", "/sign-"]) {
      expect(isPublicPage(path), path).toBe(false);
    }
  });

  it("does not open an app page just because it contains a public name", () => {
    for (const path of ["/dashboard/sign-in", "/tenders/sign-up", "/tenders/sign-in/brief"]) {
      expect(isPublicPage(path), path).toBe(false);
    }
  });
});

describe("isApiRoute", () => {
  it("is true for the UI's own server routes", () => {
    for (const path of ["/api", "/api/config", "/api/bid/health", "/api/bid/tenders/abc/documents/d1/file"]) {
      expect(isApiRoute(path), path).toBe(true);
    }
  });

  it("is false for pages, including ones whose name starts with api", () => {
    for (const path of ["/", "/dashboard", "/apix", "/api-docs", "/tenders/api"]) {
      expect(isApiRoute(path), path).toBe(false);
    }
  });
});

describe("signInRequiredResponse", () => {
  it("answers 401 with the UI's usual error shape and is never cached", async () => {
    const response = signInRequiredResponse();
    expect(response.status).toBe(401);
    expect(response.headers.get("cache-control")).toBe("no-store");
    const body = (await response.json()) as { error: { code: string; message: string; details: unknown } };
    expect(body.error.code).toBe("sign_in_required");
    expect(body.error.message).toMatch(/sign in/i);
    expect(body.error.details).toEqual({});
  });
});
