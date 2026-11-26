import { NextRequest, NextResponse } from 'next/server';
import { checkUsernameAvailability } from '@/lib/auth/userService';

export async function GET(request: NextRequest) {
  const { searchParams } = new URL(request.url);
  const username = searchParams.get('username') || '';

  if (!username) {
    return NextResponse.json(
      { available: false, error: 'Username is required.' },
      { status: 400 }
    );
  }

  const result = await checkUsernameAvailability(username);
  return NextResponse.json(result);
}

