import { NextResponse } from "next/server";
import { API_BASE_URL_WITH_VERSION } from "@shared/lib/config";
import { SESSION_COOKIE_NAME } from "@shared/lib/auth/server";

const OFIJAN_API_BASE = API_BASE_URL_WITH_VERSION;

export async function POST(request: Request) {
  // Token from the session cookie, falling back to the Authorization header
  // (same contract as the logout route).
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

    // The backend route is POST /api/v1/change-password (routes/api/v1/auth.php).
    // OFIJAN_API_BASE already ends in /v1. The old paths (/v1/v1/auth/...
    // and /v1/auth/...) don't exist, so password changes always failed.
    const response = await fetch(`${OFIJAN_API_BASE}/change-password`, {
      method: "POST",
      headers,
      body: JSON.stringify(body),
    });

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
        typeof data.message === "string" ? data.message : "Failed to change password";
      return NextResponse.json(
        { error: message, errors: data.errors ?? null },
        { status: response.status },
      );
    }

    return NextResponse.json(
      { ok: true, message: data.message ?? "Password changed successfully" },
      { status: 200 },
    );
  } catch {
    return NextResponse.json({ error: "Network error" }, { status: 500 });
  }
}
