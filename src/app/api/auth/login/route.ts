import { NextResponse } from "next/server";
import { API_BASE_URL } from "@shared/lib/config";

const OFIJAN_API_BASE = API_BASE_URL;

export async function POST(request: Request) {
  try {
    const body = await request.json();
      const { email, password, remember_me } = body;

    if (!email || !password) {
      return NextResponse.json({ error: "Missing required fields" }, { status: 400 });
    }

    const response = await fetch(`${OFIJAN_API_BASE}/login`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "Accept": "application/json"
      },
      body: JSON.stringify({ email, password, remember_me }),
    });

    const data = await response.json();

    if (!response.ok) {
      return NextResponse.json({ error: data.message || "Login failed" }, { status: response.status });
    }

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
  } catch (error) {
    console.error("Login error:", error);
    return NextResponse.json({ error: "Network error" }, { status: 500 });
  }
}
