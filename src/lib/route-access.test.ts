import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { NextRequest } from "next/server";

// Clerk's session check is replaced, so these tests need no Clerk keys and no network.
const { authMock } = vi.hoisted(() => ({ authMock: vi.fn() }));
vi.mock("@clerk/nextjs/server", () => ({ auth: authMock }));

import { GET as configGet } from "@/app/api/config/route";
import { GET as bidGet, POST as bidPost } from "@/app/api/bid/[...path]/route";

const SIGNED_IN = { isAuthenticated: true, userId: "user_test" };
const SIGNED_OUT = { isAuthenticated: false, userId: null };

function getRequest(path: string, host = "127.0.0.1:3000"): NextRequest {
  return new NextRequest(`http://127.0.0.1:3000${path}`, { headers: { host } });
}

function postRequest(path: string): NextRequest {
  return new NextRequest(`http://127.0.0.1:3000${path}`, {
    method: "POST",
    headers: {
      host: "127.0.0.1:3000",
      origin: "http://127.0.0.1:3000",
      "sec-fetch-site": "same-origin",
      "content-type": "application/json",
    },
    body: JSON.stringify({ question: "What is the bid security?" }),
  });
}

function params(...path: string[]) {
  return { params: Promise.resolve({ path }) };
}

describe("the server routes need a signed-in user", () => {
  const fetchMock = vi.fn();

  beforeEach(() => {
    fetchMock.mockImplementation(async () => Response.json({ ok: true }));
    vi.stubGlobal("fetch", fetchMock);
    vi.stubEnv("BID_SETU_API_URL", "http://api.test");
    vi.stubEnv("BID_SETU_API_KEY", "secret-admin-key-for-tests");
    vi.stubEnv("BID_SETU_UI_ALLOWED_HOSTS", "");
  });

  afterEach(() => {
    vi.unstubAllGlobals();
    vi.unstubAllEnvs();
    vi.clearAllMocks();
  });

  it("refuses a read without a session and calls nothing", async () => {
    authMock.mockResolvedValue(SIGNED_OUT);
    const response = await bidGet(getRequest("/api/bid/health"), params("health"));
    expect(response.status).toBe(401);
    const body = (await response.json()) as { error: { code: string } };
    expect(body.error.code).toBe("sign_in_required");
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it("refuses a paid action without a session, so the admin key is never used", async () => {
    authMock.mockResolvedValue(SIGNED_OUT);
    const response = await bidPost(postRequest("/api/bid/ask"), params("ask"));
    expect(response.status).toBe(401);
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it("does not tell a visitor without a session which paths exist", async () => {
    authMock.mockResolvedValue(SIGNED_OUT);
    const unknown = await bidGet(getRequest("/api/bid/no/such/path"), params("no", "such", "path"));
    expect(unknown.status).toBe(401);

    authMock.mockResolvedValue(SIGNED_IN);
    const unknownSignedIn = await bidGet(getRequest("/api/bid/no/such/path"), params("no", "such", "path"));
    expect(unknownSignedIn.status).toBe(404);
  });

  it("passes a signed-in read on, without the admin key", async () => {
    authMock.mockResolvedValue(SIGNED_IN);
    const response = await bidGet(getRequest("/api/bid/health"), params("health"));
    expect(response.status).toBe(200);
    expect(fetchMock).toHaveBeenCalledTimes(1);
    const [url, init] = fetchMock.mock.calls[0] as [string, RequestInit];
    expect(url).toBe("http://api.test/api/v1/health");
    expect(new Headers(init.headers).has("x-api-key")).toBe(false);
  });

  it("passes a signed-in paid action on with the admin key from the server", async () => {
    authMock.mockResolvedValue(SIGNED_IN);
    const response = await bidPost(postRequest("/api/bid/ask"), params("ask"));
    expect(response.status).toBe(200);
    const [url, init] = fetchMock.mock.calls[0] as [string, RequestInit];
    expect(url).toBe("http://api.test/api/v1/ask");
    expect(new Headers(init.headers).get("x-api-key")).toBe("secret-admin-key-for-tests");
  });

  it("still refuses a foreign host when the user is signed in", async () => {
    authMock.mockResolvedValue(SIGNED_IN);
    const response = await bidGet(getRequest("/api/bid/health", "evil.example"), params("health"));
    expect(response.status).toBe(403);
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it("keeps the settings route behind the sign-in too, and never returns the key", async () => {
    authMock.mockResolvedValue(SIGNED_OUT);
    const refused = await configGet(getRequest("/api/config"));
    expect(refused.status).toBe(401);

    authMock.mockResolvedValue(SIGNED_IN);
    const allowed = await configGet(getRequest("/api/config"));
    expect(allowed.status).toBe(200);
    const text = await allowed.text();
    expect(JSON.parse(text)).toEqual({ apiUrl: "http://api.test", keyConfigured: true });
    expect(text).not.toContain("secret-admin-key-for-tests");
  });
});
