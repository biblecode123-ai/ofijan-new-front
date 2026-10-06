import { NextResponse } from "next/server";
import { API_BASE_URL_WITH_VERSION } from "@shared/lib/config";
import { clientIp, isRateLimited, recordFailure } from "@shared/lib/rateLimit";

const OFIJAN_API_BASE = API_BASE_URL_WITH_VERSION;

/**
 * Proxy for POST /reset-password (the form the emailed link lands on).
 *
 * The backend validates the hashed, single-use, 60-minute token via the
 * Password broker and revokes all sessions after a successful reset.
 * The proxy adds a coarse per-IP cap against token brute-force traffic.
 */
export async function POST(request: Request) {
  try {
    const rateKey = `reset:${clientIp(request)}`;
    if (isRateLimited(rateKey)) {
      return NextResponse.json(
        { error: "Too many attempts. Please request a fresh reset link." },
        { status: 429 },
      );
    }

    const body = await request.json();
    const email = String(body?.email ?? "").trim().toLowerCase();
    const token = String(body?.token ?? "");
    const password = String(body?.password ?? "");

    if (!email || !token || !password) {
      return NextResponse.json({ error: "Missing required fields" }, { status: 400 });
    }

    const response = await fetch(`${OFIJAN_API_BASE}/reset-password`, {
      method: "POST",
      headers: { "Content-Type": "application/json", "Accept": "application/json" },
      body: JSON.stringify({
        email,
        token,
        password,
        password_confirmation: String(body?.password_confirmation ?? password),
      }),
    });

    const raw = await response.text().catch(() => "");
    let data: Record<string, unknown> = {};
    try {
      data = raw ? JSON.parse(raw.replace(/^\uFEFF/, "")) : {};
    } catch {
      /* non-JSON body */
    }

    if (!response.ok) {
      if (response.status < 500) recordFailure(rateKey);
      const message =
        typeof data.message === "string"
          ? data.message
          : "This password reset link is invalid or has expired.";
      return NextResponse.json({ error: message }, { status: response.status });
    }

    return NextResponse.json(
      { message: data.message ?? "Your password has been reset successfully." },
      { status: 200 },
    );
  } catch {
    return NextResponse.json({ error: "Network error" }, { status: 500 });
  }
}
