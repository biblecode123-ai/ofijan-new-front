import { NextResponse } from "next/server";
import { API_BASE_URL_WITH_VERSION } from '@shared/lib/config';
import { isRateLimited, recordFailure, clearAttempts, clientIp } from '@shared/lib/rateLimit';

export async function POST(request: Request) {
  try {
    const body = await request.json();

    // Abuse guard: only FAILED registrations count, and the key is IP +
    // account so a shared campus connection (or a missing X-Forwarded-For
    // header) can't lock everyone out behind one bucket.
    const rateKey = `register:${clientIp(request)}:${String(body?.email ?? "").trim().toLowerCase()}`;
    if (isRateLimited(rateKey)) {
      return NextResponse.json(
        { error: "Too many registration attempts. Please try again in a few minutes." },
        { status: 429 },
      );
    }

    const {
      fullName,
      email,
      phone,
      telegramUsername,
      preferredCategories,
      password,
      password_confirmation,
      referral_code,
      visitor_id,
      // Optional profile-at-signup fields. Ids are the stable source of truth
      // (survive backend renames); names are kept as a fallback, mirroring the
      // /student/profile update payload.
      departmentId,
      universityId,
      department,
      university,
    } = body;

    const response = await fetch(`${API_BASE_URL_WITH_VERSION}/register`, {
      method: "POST",
      headers: { 
        "Content-Type": "application/json",
        "Accept": "application/json"
      },
      body: JSON.stringify({
        name: fullName,
        email,
        password,
        password_confirmation,
        telegram_username: telegramUsername,
        phone_number: phone,
        role: "student",
        ...(typeof referral_code === "string" ? { referral_code } : {}),
        ...(typeof visitor_id === "string" ? { visitor_id } : {}),
        // Only forward ids when actually resolved — a null id is a no-op for
        // the stored column instead of a destructive null write.
        ...(departmentId != null ? { department_id: departmentId } : {}),
        ...(universityId != null ? { university_id: universityId } : {}),
        ...(department ? { department, department_name: department } : {}),
        ...(university ? { university, university_name: university } : {}),
      }),
    });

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
      /* HTML / empty body */
    }
    
    if (!response.ok) {
      // Count only client-side failures (4xx) — a backend outage (5xx) is
      // not the user's fault and shouldn't burn their retry allowance.
      if (response.status < 500) recordFailure(rateKey);
      const err = typeof data.error === "string" ? data.error : undefined;
      const msg = typeof data.message === "string" ? data.message : undefined;
      return NextResponse.json({ 
        error: err || msg || "Registration failed",
        message: msg || err || "Registration failed",
        errors: data.errors || null
      }, { status: response.status });
    }

    // A successful registration clears the failure history for this IP.
    clearAttempts(rateKey);

    const tokenPayload = data.token || data.access_token || data.data?.token || data.data?.access_token;
    const userPayload = data.user || data.data?.user;

    const nextResponse = NextResponse.json({ user: userPayload, token: tokenPayload }, { status: 201 });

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
  } catch {
    return NextResponse.json({ error: "Network error" }, { status: 500 });
  }
}
