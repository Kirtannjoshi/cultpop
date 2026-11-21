import { NextRequest } from 'next/server';

export function verifyCronAuth(request: NextRequest): boolean {
  const secret = process.env.CRON_SECRET;
  if (!secret) {
    // If not configured in environment, allow only in local development
    return process.env.NODE_ENV === 'development';
  }

  const authHeader = request.headers.get('authorization');
  if (authHeader && authHeader.trim() === `Bearer ${secret.trim()}`) {
    return true;
  }

  const querySecret = request.nextUrl.searchParams.get('secret');
  if (querySecret && querySecret.trim() === secret.trim()) {
    return true;
  }

  return false;
}

