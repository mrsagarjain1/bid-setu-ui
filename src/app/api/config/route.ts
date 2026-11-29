import type { NextRequest } from "next/server";
import { isAllowedHost } from "@/lib/proxy-rules";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";

/** What the Settings page shows. It says whether a key is set, never what the key is. */
export function GET(request: NextRequest): Response {
  const extra = (process.env.BID_SETU_UI_ALLOWED_HOSTS ?? "")
    .split(",")
    .map((host) => host.trim().toLowerCase())
    .filter(Boolean);
  if (!isAllowedHost(request.headers.get("host"), extra)) {
    return Response.json(
      { error: { code: "forbidden_host", message: "This UI only answers on localhost.", details: {} } },
      { status: 403 },
    );
  }
  return Response.json(
    {
      apiUrl: (process.env.BID_SETU_API_URL ?? "http://127.0.0.1:8000").replace(/\/+$/, ""),
      keyConfigured: Boolean(process.env.BID_SETU_API_KEY?.trim()),
    },
    { headers: { "cache-control": "no-store" } },
  );
}
