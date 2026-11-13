import { cookies } from "next/headers";
import { NextResponse } from "next/server";

import { getUserBySessionToken, SESSION_COOKIE_NAME } from "@shared/lib/auth/server";

export async function GET(request: Request) {
  const cookieStore = await cookies();
  let token = cookieStore.get(SESSION_COOKIE_NAME)?.value;

  // Fallback to Authorization header if cookie not present
  if (!token) {
    const authHeader = request.headers.get("Authorization");
    if (authHeader && authHeader.startsWith("Bearer ")) {
      token = authHeader.substring(7);
    }
  }

  if (!token) {
    return NextResponse.json({ user: null }, { status: 401 });
  }

  try {
    const user = await getUserBySessionToken(token);

    if (!user) {
      return NextResponse.json({ user: null }, { status: 401 });
    }

    return NextResponse.json({ user }, { status: 200 });
  } catch {
    return NextResponse.json({ user: null }, { status: 500 });
  }
}
