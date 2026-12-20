import { NextResponse, type NextRequest } from 'next/server';

const PUBLIC_ADMIN = ['/admin/login', '/admin/forgot-password', '/admin/reset-password'];

/**
 * Protects /admin/* pages. A session is present when the httpOnly refresh cookie exists;
 * the API still verifies every request (JWT + role), so this is a UX guard, not the security boundary.
 */
export function middleware(req: NextRequest) {
  const { pathname, search } = req.nextUrl;
  const hasSession = Boolean(req.cookies.get('refresh_token')?.value);
  const isPublicAdmin = PUBLIC_ADMIN.some((p) => pathname.startsWith(p));

  if (!isPublicAdmin && !hasSession) {
    const url = req.nextUrl.clone();
    url.pathname = '/admin/login';
    url.search = `?next=${encodeURIComponent(pathname + search)}`;
    return NextResponse.redirect(url);
  }
  if (pathname.startsWith('/admin/login') && hasSession) {
    const url = req.nextUrl.clone();
    url.pathname = '/admin';
    url.search = '';
    return NextResponse.redirect(url);
  }
  const res = NextResponse.next();
  res.headers.set('X-Robots-Tag', 'noindex, nofollow');
  return res;
}

export const config = { matcher: ['/admin/:path*'] };
