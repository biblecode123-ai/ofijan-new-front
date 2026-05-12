import { NextResponse } from "next/server";

const OFIJAN_API_BASE = "https://ofijan.barakaagroplc.com/api";

export async function POST(request: Request) {
  try {
    const body = await request.json();
    const { fullName, email, phone, telegramUsername, preferredCategories, password } = body;

    const response = await fetch(`${OFIJAN_API_BASE}/register`, {
      method: "POST",
      headers: { 
        "Content-Type": "application/json",
        "Accept": "application/json"
      },
      body: JSON.stringify({
        name: fullName,
        email,
        password,
        password_confirmation: password,
        telegram_username: telegramUsername,
        phone_number: phone,
        role: "student"
      }),
    });

    const data = await response.json();

    if (!response.ok) {
      return NextResponse.json({ 
        error: data.message || "Registration failed",
        errors: data.errors // Pass through the validation errors object
      }, { status: response.status });
    }

    const nextResponse = NextResponse.json({ user: data.user, token: data.token }, { status: 201 });

    nextResponse.cookies.set({
      name: "ofijan_token",
      value: data.token,
      httpOnly: true,
      secure: process.env.NODE_ENV === "production",
      sameSite: "lax",
      maxAge: 60 * 60 * 24 * 7, // 7 days
      path: "/",
    });

    return nextResponse;
  } catch (error) {
    console.error("Register error:", error);
    return NextResponse.json({ error: "Network error" }, { status: 500 });
  }
}
