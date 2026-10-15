import { NextResponse } from "next/server";
import { API_BASE_URL_WITH_VERSION } from "@shared/lib/config";
import { clientIp, isRateLimited, recordFailure } from "@shared/lib/rateLimit";

const OFIJAN_API_BASE = API_BASE_URL_WITH_VERSION;

/**
 * Proxy for POST /forgot-password.
 *
 * The backend already throttles per-email (broker: 60s) and per-route
 * (3/min), and answers identically whether or not the address exists.
 * This proxy adds a coarse per-IP cap so one client cannot spam the
 * backend's mail infrastructure from a single machine.
 */
export async function POST(request: Request) {
  try {
    const rateKey = `forgot:${clientIp(request)}`;
    if (isRateLimited(rateKey)) {
      return NextResponse.json(
        { error: "Too many reset requests. Please try again in a few minutes." },
        { status: 429 },
      );
    }

    const body = await request.json();
    if (!body?.email) {
      return NextResponse.json({ error: "Email is required" }, { status: 400 });
    }

    const response = await fetch(`${OFIJAN_API_BASE}/forgot-password`, {
      method: "POST",
      headers: { "Content-Type": "application/json", "Accept": "application/json" },
      body: JSON.stringify({ email: String(body.email).trim().toLowerCase() }),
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
      const message = typeof data.message === "string" ? data.message : "Failed to send reset email.";
      return NextResponse.json({ error: message }, { status: response.status });
    }

    // Backend response is already enumeration-safe: identical whether or
    // not the email exists. Forward it verbatim.
    return NextResponse.json(data, { status: 200 });
  } catch {
    return NextResponse.json({ error: "Network error" }, { status: 500 });
  }
}
