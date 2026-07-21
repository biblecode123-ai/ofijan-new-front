import { NextRequest, NextResponse } from 'next/server';

export async function GET(request: NextRequest) {
  // Redirect to local backend Google OAuth endpoint
  const backendUrl = 'http://localhost:8000/api';
  const googleAuthUrl = `${backendUrl}/auth/google`;
  
  return NextResponse.redirect(googleAuthUrl);
}
