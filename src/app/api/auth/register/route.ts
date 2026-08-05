import { NextResponse } from "next/server";
import { API_BASE_URL } from '@shared/lib/config';

export async function POST(request: Request) {
  try {
    const body = await request.json();
    const {
      fullName,
      email,
      phone,
      telegramUsername,
      preferredCategories,
      password,
      // Optional profile-at-signup fields. Ids are the stable source of truth
      // (survive backend renames); names are kept as a fallback, mirroring the
      // /student/profile update payload.
      departmentId,
      universityId,
      department,
      university,
    } = body;

    const response = await fetch(`${API_BASE_URL}/register`, {
      method: "POST",
      headers: { 
        "Content-Type": "application/json",
        "Accept": "application/json"
      },
      body: JSON.stringify({
        name: fullName,
        email,
        password,
        telegram_username: telegramUsername,
        phone_number: phone,
        role: "student",
        // Only forward ids when actually resolved — a null id is a no-op for
        // the stored column instead of a destructive null write.
        ...(departmentId != null ? { department_id: departmentId } : {}),
        ...(universityId != null ? { university_id: universityId } : {}),
        ...(department ? { department, department_name: department } : {}),
        ...(university ? { university, university_name: university } : {}),
      }),
    });

    const data = await response.json();
    
    if (!response.ok) {
      return NextResponse.json({ 
        error: data.error || data.message || "Registration failed",
        message: data.message || data.error || "Registration failed",
        errors: data.errors || null
      }, { status: response.status });
    }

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
  } catch (error) {
    console.error("Register error:", error);
    return NextResponse.json({ error: "Network error" }, { status: 500 });
  }
}
