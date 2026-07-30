import { NextRequest, NextResponse } from 'next/server';
import { API_BASE_URL } from '@shared/lib/config';

export async function GET(request: NextRequest) {
  // Redirect to backend Google OAuth endpoint
  const googleAuthUrl = `${API_BASE_URL}/auth/google`;

  return NextResponse.redirect(googleAuthUrl);
}
