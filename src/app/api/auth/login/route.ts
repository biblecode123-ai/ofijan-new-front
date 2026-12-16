import { NextResponse } from "next/server";
import { API_BASE_URL_WITH_VERSION } from "@shared/lib/config";
import { isRateLimited, recordFailure, clearAttempts, clientIp } from "@shared/lib/rateLimit";

const OFIJAN_API_BASE = API_BASE_URL_WITH_VERSION;

export async function POST(request: Request) {
  try {
    const body = await request.json();
      const { email, password, remember_me } = body;

    if (!email || !password) {
      return NextResponse.json({ error: "Missing required fields" }, { status: 400 });
    }

    // Brute-force guard: only FAILED logins count against the limit, and the
    // key is IP + account so a typo'd password on a shared campus connection
    // can't lock out everyone behind the same NAT IP.
    const rateKey = `login:${clientIp(request)}:${String(email).trim().toLowerCase()}`;
    if (isRateLimited(rateKey)) {
      return NextResponse.json(
        { error: "Too many login attempts. Please try again in a few minutes." },
        { status: 429 },
      );
    }

    const response = await fetch(`${OFIJAN_API_BASE}/login`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "Accept": "application/json"
      },
      body: JSON.stringify({ email, password, remember_me }),
    });

    if (!response.ok) {
      const errorText = await response.text();
      console.error(`Login failed: ${response.status} ${response.statusText}. Body: ${errorText.substring(0, 500)}`);
      // Count only client-side failures (4xx) — a backend outage (5xx) is
      // not the user's fault and shouldn't burn their retry allowance.
      if (response.status < 500) recordFailure(rateKey);
      
      let errorMessage = "Login failed";
      try {
        const errorData = JSON.parse(errorText);
        errorMessage = errorData.message || errorData.error || errorMessage;
      } catch {
        // Not JSON
      }
      return NextResponse.json({ error: errorMessage }, { status: response.status });
    }

    // Read as text first: the backend can answer with an HTML error page
    // instead of JSON, and throwing in response.json() would skip the
    // rate-limit failure recording (and hide the real message). Strip a
    // leading UTF-8 BOM — the backend BOM-prefixes some responses, which
    // would otherwise make JSON.parse throw on an otherwise valid body.
    const raw = await response.text().catch(() => "");
    let data: any = {};
    try {
      data = raw ? JSON.parse(raw.replace(/^\uFEFF/, "")) : {};
    } catch {
      console.error("Failed to parse successful login response as JSON");
      return NextResponse.json({ error: "Invalid response from server" }, { status: 502 });
    }

    // A successful login clears the failure history for this IP.
    clearAttempts(rateKey);

    const tokenPayload = data.token || data.access_token || data.data?.token || data.data?.access_token;
    const userPayload = data.user || data.data?.user;

    const nextResponse = NextResponse.json({ user: userPayload, token: tokenPayload }, { status: 200 });

    if (tokenPayload) {
      nextResponse.cookies.set({
        name: "ofijan_token",
        value: tokenPayload,
        httpOnly: true,
        secure: process.env.NODE_ENV === "production",
        sameSite: "lax",
        maxAge: 60 * 60 * 24 * 7, // 7 days
        path: "/",
      });
    }

    return nextResponse;
  } catch (err: any) {
    console.error("LOGIN ROUTE ERROR:", err);
    return NextResponse.json({ error: err?.message || "Network error" }, { status: 500 });
  }
}
