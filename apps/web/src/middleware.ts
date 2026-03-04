import type { NextRequest } from 'next/server';
import { NextResponse } from 'next/server';

const PUBLIC_PATHS = ['/login', '/register'];
const AUTH_REDIRECT_PATH = '/dashboard';
const LOGIN_PATH = '/login';
const CHANGE_PASSWORD_PATH = '/change-password';

/**
 * Decode JWT payload without signature verification (for routing decisions only).
 */
function decodeJwtPayload(
  token: string,
): { sub: string; passwordExpired?: boolean; exp: number } | null {
  try {
    const parts = token.split('.');
    if (parts.length !== 3) return null;
    const parsed: unknown = JSON.parse(Buffer.from(parts[1]!, 'base64url').toString('utf-8'));
    return parsed as { sub: string; passwordExpired?: boolean; exp: number };
  } catch {
    return null;
  }
}

export function middleware(request: NextRequest): NextResponse {
  const { pathname } = request.nextUrl;

  // Skip API routes and static files
  if (pathname.startsWith('/api') || pathname.startsWith('/_next') || pathname.includes('.')) {
    return NextResponse.next();
  }

  const accessToken = request.cookies.get('accessToken')?.value;

  // No token — user is unauthenticated
  if (!accessToken) {
    if (PUBLIC_PATHS.includes(pathname)) {
      return NextResponse.next();
    }
    // Redirect unprotected root and protected routes to login
    return NextResponse.redirect(new URL(LOGIN_PATH, request.url));
  }

  // Has token — decode to check claims
  const payload = decodeJwtPayload(accessToken);

  // Invalid or expired token
  if (!payload || payload.exp * 1000 < Date.now()) {
    // Clear the invalid token and redirect to login
    const response = NextResponse.redirect(new URL(LOGIN_PATH, request.url));
    response.cookies.delete('accessToken');
    return response;
  }

  // Password expired — force change-password page
  if (payload.passwordExpired && pathname !== CHANGE_PASSWORD_PATH) {
    return NextResponse.redirect(new URL(CHANGE_PASSWORD_PATH, request.url));
  }

  // Authenticated user on public pages → redirect to dashboard
  if (PUBLIC_PATHS.includes(pathname) || pathname === '/') {
    return NextResponse.redirect(new URL(AUTH_REDIRECT_PATH, request.url));
  }

  return NextResponse.next();
}

export const config = {
  matcher: ['/((?!_next/static|_next/image|favicon.ico).*)'],
};
