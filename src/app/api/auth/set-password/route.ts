import { NextResponse } from "next/server";
import { API_BASE_URL_WITH_VERSION } from "@shared/lib/config";
import { SESSION_COOKIE_NAME } from "@shared/lib/auth/server";

const OFIJAN_API_BASE = API_BASE_URL_WITH_VERSION;

/**
 * Proxy for POST /set-password (first-time password setup for social
 * sign-ups). Same contract as the change-password proxy: token from the
 * session cookie with an Authorization-header fallback.
 */
export async function POST(request: Request) {
  const cookieHeader = request.headers.get("cookie") ?? "";
  let token = cookieHeader
    .split(";")
    .map((v) => v.trim())
    .find((v) => v.startsWith(`${SESSION_COOKIE_NAME}=`))
    ?.split("=")[1];

  if (!token) {
    const authHeader = request.headers.get("Authorization");
    if (authHeader && authHeader.startsWith("Bearer ")) {
      token = authHeader.substring(7);
    }
  }

  if (!token) {
    return NextResponse.json({ error: "Not authenticated" }, { status: 401 });
  }

  try {
    const body = await request.json();
    const headers = {
      "Content-Type": "application/json",
      "Accept": "application/json",
      "Authorization": `Bearer ${token}`,
    };

    // The route lives at /api/v1/set-password (auth.php mounts directly under
    // v1); fall back to the unversioned legacy mirror for older deployments.
    let response = await fetch(`${OFIJAN_API_BASE}/v1/set-password`, {
      method: "POST",
      headers,
      body: JSON.stringify(body),
    });

    if (response.status === 404 || response.status === 405) {
      const fallback = await fetch(`${OFIJAN_API_BASE}/set-password`, {
        method: "POST",
        headers,
        body: JSON.stringify(body),
      });
      response = fallback.ok ? fallback : response;
    }

    // Read as text first: the backend can answer with an HTML error page
    // instead of JSON. Strip a leading UTF-8 BOM if present.
    const raw = await response.text().catch(() => "");
    let data: any = {};
    try {
      data = raw ? JSON.parse(raw.replace(/^\uFEFF/, "")) : {};
    } catch {
      /* HTML / empty body */
    }

    if (!response.ok) {
      const message =
        typeof data.message === "string" ? data.message : "Failed to set password";
      return NextResponse.json(
        { error: message, errors: data.errors ?? null },
        { status: response.status },
      );
    }

    return NextResponse.json(
      { ok: true, message: data.message ?? "Password set successfully" },
      { status: 200 },
    );
  } catch {
    return NextResponse.json({ error: "Network error" }, { status: 500 });
  }
}
