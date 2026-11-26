import { NextRequest, NextResponse } from 'next/server';
import { createCredentialsUser, CURRENT_TERMS_VERSION } from '@/lib/auth/userService';

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const { username, password, termsAccepted, termsVersion } = body || {};

    const result = await createCredentialsUser({
      username,
      password,
      termsAccepted: Boolean(termsAccepted),
      termsVersion: typeof termsVersion === 'string' ? termsVersion : CURRENT_TERMS_VERSION,
    });

    if (!result.success) {
      return NextResponse.json(
        { error: result.error || 'Failed to create account.' },
        { status: result.status || 400 }
      );
    }

    return NextResponse.json(
      {
        success: true,
        user: {
          id: result.user?._id?.toString(),
          username: result.user?.username,
          role: result.user?.role || 'user',
          termsAcceptedAt: result.user?.termsAcceptedAt,
          termsVersion: result.user?.termsVersion,
        },
      },
      { status: 201 }
    );
  } catch (err: any) {
    console.error('Signup API error:', err);
    return NextResponse.json(
      { error: 'Internal server error. Please try again.' },
      { status: 500 }
    );
  }
}

