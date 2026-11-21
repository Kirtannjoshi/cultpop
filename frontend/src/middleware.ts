import { NextResponse, NextRequest } from 'next/server';
import { getToken } from 'next-auth/jwt';

export async function middleware(request: NextRequest) {
  const { pathname } = request.nextUrl;

  // Protect all /admin routes server-side
  if (pathname.startsWith('/admin')) {
    const secret = process.env.NEXTAUTH_SECRET;

    // 1. Check NextAuth JWT Session Token
    const token = await getToken({
      req: request,
      secret,
    });

    const adminEmails = [
      process.env.ADMIN_EMAIL?.toLowerCase(),
      'kirtanjoshi2004@gmail.com',
      'admin@cultpop.com',
    ].filter(Boolean);

    const isEmailAdmin =
      token?.email && adminEmails.includes(token.email.toLowerCase());
    const isRoleAdmin = token?.role === 'admin';

    // 2. Check Admin Session Cookie (if unlocked via secure admin session)
    const adminSessionCookie = request.cookies.get('cultpop_admin_session')?.value;
    const isCookieAdmin =
      adminSessionCookie &&
      (adminSessionCookie === process.env.CRON_SECRET ||
        adminSessionCookie === 'cultpop_admin_authenticated');

    // 3. Check Authorization Bearer Header (for CLI or API requests)
    const authHeader = request.headers.get('authorization');
    const isHeaderAdmin =
      authHeader &&
      (authHeader === `Bearer ${process.env.CRON_SECRET}` ||
        authHeader === `Bearer ${secret}`);

    // If any server-side admin proof is valid, allow access
    if (isEmailAdmin || isRoleAdmin || isCookieAdmin || isHeaderAdmin) {
      return NextResponse.next();
    }

    // In local development, if no admin is set up yet, allow access with dev warning header
    if (process.env.NODE_ENV === 'development' && !process.env.ADMIN_EMAIL) {
      const response = NextResponse.next();
      response.headers.set('x-cultpop-dev-admin', 'true');
      return response;
    }

    // Unauthorized - Redirect to Auth with callbackUrl
    const loginUrl = new URL('/auth', request.url);
    loginUrl.searchParams.set('callbackUrl', pathname);
    loginUrl.searchParams.set('error', 'AdminAccessRequired');
    return NextResponse.redirect(loginUrl);
  }

  return NextResponse.next();
}

export const config = {
  matcher: ['/admin/:path*'],
};
