import { cookies } from 'next/headers';

const ACCESS_TOKEN_KEY = 'accessToken';
const REFRESH_TOKEN_KEY = 'refreshToken';

interface JwtPayload {
  sub: string;
  email: string;
  role: string;
  passwordExpired: boolean;
  exp: number;
  iat: number;
}

/**
 * Decode a JWT without verifying the signature (client-side user info only).
 * The gateway verifies signatures — the web app only reads claims for display.
 */
function decodeJwt(token: string): JwtPayload | null {
  try {
    const parts = token.split('.');
    if (parts.length !== 3) return null;
    const payload: unknown = JSON.parse(Buffer.from(parts[1]!, 'base64url').toString('utf-8'));
    return payload as JwtPayload;
  } catch {
    return null;
  }
}

/**
 * Read the access token from httpOnly cookies (server-side only).
 */
export async function getAccessToken(): Promise<string | undefined> {
  const cookieStore = await cookies();
  return cookieStore.get(ACCESS_TOKEN_KEY)?.value;
}

/**
 * Read the refresh token from httpOnly cookies (server-side only).
 */
export async function getRefreshToken(): Promise<string | undefined> {
  const cookieStore = await cookies();
  return cookieStore.get(REFRESH_TOKEN_KEY)?.value;
}

/**
 * Get the current user's claims from the access token cookie.
 * Returns null if no valid token is present.
 */
export async function getCurrentUser(): Promise<JwtPayload | null> {
  const token = await getAccessToken();
  if (!token) return null;

  const payload = decodeJwt(token);
  if (!payload) return null;

  // Check if expired
  if (payload.exp * 1000 < Date.now()) return null;

  return payload;
}

/**
 * Check if the user is authenticated (has a valid, non-expired access token).
 */
export async function isAuthenticated(): Promise<boolean> {
  const user = await getCurrentUser();
  return user !== null;
}

export { ACCESS_TOKEN_KEY, REFRESH_TOKEN_KEY };
export type { JwtPayload };
