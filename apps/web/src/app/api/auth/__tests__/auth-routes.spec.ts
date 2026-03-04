/**
 * @jest-environment node
 */

/**
 * Tests for BFF auth API routes: /api/auth/login, /api/auth/refresh, /api/auth/logout
 *
 * These test the route handler functions directly with mocked Next.js APIs.
 */

/* eslint-disable @typescript-eslint/no-unsafe-assignment */

// ── Mock values ──────────────────────────────────────────────────────
const mockCookieStore = {
  get: jest.fn(),
  set: jest.fn(),
  delete: jest.fn(),
};

const mockGraphqlRequest = jest.fn();
const mockCookies = jest.fn().mockResolvedValue(mockCookieStore);

// ── Mocks ────────────────────────────────────────────────────────────
jest.mock('next/server', () => ({
  NextResponse: {
    json: (body: unknown, init?: { status?: number }) => ({
      status: init?.status ?? 200,
      json: () => Promise.resolve(body),
    }),
  },
}));

jest.mock('next/headers', () => ({
  cookies: (...args: unknown[]) => mockCookies(...args),
}));

jest.mock('../../../../lib/apollo-client', () => ({
  graphqlRequest: (...args: unknown[]) => mockGraphqlRequest(...args),
}));

import { POST as loginHandler } from '../login/route';
import { POST as refreshHandler } from '../refresh/route';
import { POST as logoutHandler } from '../logout/route';

describe('/api/auth/login', () => {
  beforeEach(() => {
    mockGraphqlRequest.mockReset();
    mockCookieStore.get.mockReset();
    mockCookieStore.set.mockReset();
    mockCookieStore.delete.mockReset();
  });

  it('should return 400 if email or password is missing', async () => {
    const request = new Request('http://localhost/api/auth/login', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email: '', password: '' }),
    });

    const response = await loginHandler(request);
    const body = await response.json();

    expect(response.status).toBe(400);
    expect(body.error).toBe('Email and password are required');
  });

  it('should return 401 when gateway returns GraphQL errors', async () => {
    mockGraphqlRequest.mockResolvedValueOnce({
      errors: [{ message: 'Invalid credentials', extensions: { code: 'INVALID_CREDENTIALS' } }],
    });

    const request = new Request('http://localhost/api/auth/login', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email: 'test@x.com', password: 'wrong' }),
    });

    const response = await loginHandler(request);
    const body = await response.json();

    expect(response.status).toBe(401);
    expect(body.error).toBe('Invalid credentials');
    expect(body.code).toBe('INVALID_CREDENTIALS');
  });

  it('should set httpOnly cookies and return success on valid login', async () => {
    mockGraphqlRequest.mockResolvedValueOnce({
      data: {
        login: {
          accessToken: 'access-jwt',
          refreshToken: 'refresh-opaque',
          passwordExpired: false,
        },
      },
    });

    const request = new Request('http://localhost/api/auth/login', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email: 'user@x.com', password: 'Str0ng!' }),
    });

    const response = await loginHandler(request);
    const body = await response.json();

    expect(response.status).toBe(200);
    expect(body.success).toBe(true);
    expect(body.passwordExpired).toBe(false);

    // Verify cookies were set
    expect(mockCookieStore.set).toHaveBeenCalledTimes(2);
    expect(mockCookieStore.set).toHaveBeenCalledWith(
      'accessToken',
      'access-jwt',
      expect.objectContaining({ httpOnly: true, sameSite: 'lax', path: '/' }),
    );
    expect(mockCookieStore.set).toHaveBeenCalledWith(
      'refreshToken',
      'refresh-opaque',
      expect.objectContaining({ httpOnly: true, sameSite: 'lax', path: '/' }),
    );
  });

  it('should return passwordExpired flag when password is expired', async () => {
    mockGraphqlRequest.mockResolvedValueOnce({
      data: {
        login: {
          accessToken: 'access-jwt',
          refreshToken: 'refresh-opaque',
          passwordExpired: true,
        },
      },
    });

    const request = new Request('http://localhost/api/auth/login', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email: 'user@x.com', password: 'Old1!' }),
    });

    const response = await loginHandler(request);
    const body = await response.json();

    expect(body.success).toBe(true);
    expect(body.passwordExpired).toBe(true);
  });

  it('should return 500 when gateway returns no data', async () => {
    mockGraphqlRequest.mockResolvedValueOnce({ data: null });

    const request = new Request('http://localhost/api/auth/login', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email: 'user@x.com', password: 'Pass1!' }),
    });

    const response = await loginHandler(request);
    expect(response.status).toBe(500);
  });
});

describe('/api/auth/refresh', () => {
  beforeEach(() => {
    mockGraphqlRequest.mockReset();
    mockCookieStore.get.mockReset();
    mockCookieStore.set.mockReset();
    mockCookieStore.delete.mockReset();
  });

  it('should return 401 if no refresh token cookie exists', async () => {
    mockCookieStore.get.mockReturnValueOnce(undefined);

    const response = await refreshHandler();
    const body = await response.json();

    expect(response.status).toBe(401);
    expect(body.error).toBe('No refresh token found');
  });

  it('should rotate cookies on successful refresh', async () => {
    mockCookieStore.get.mockReturnValueOnce({ value: 'old-refresh' });
    mockGraphqlRequest.mockResolvedValueOnce({
      data: {
        refreshToken: {
          accessToken: 'new-access',
          refreshToken: 'new-refresh',
        },
      },
    });

    const response = await refreshHandler();
    const body = await response.json();

    expect(response.status).toBe(200);
    expect(body.success).toBe(true);

    // Old token sent to gateway
    expect(mockGraphqlRequest).toHaveBeenCalledWith(
      expect.any(String),
      { token: 'old-refresh' },
    );

    // New cookies set
    expect(mockCookieStore.set).toHaveBeenCalledWith(
      'accessToken',
      'new-access',
      expect.objectContaining({ httpOnly: true }),
    );
    expect(mockCookieStore.set).toHaveBeenCalledWith(
      'refreshToken',
      'new-refresh',
      expect.objectContaining({ httpOnly: true }),
    );
  });

  it('should clear cookies when refresh fails', async () => {
    mockCookieStore.get.mockReturnValueOnce({ value: 'expired-token' });
    mockGraphqlRequest.mockResolvedValueOnce({
      errors: [{ message: 'Token expired' }],
    });

    const response = await refreshHandler();
    const body = await response.json();

    expect(response.status).toBe(401);
    expect(body.error).toBe('Token expired');
    expect(mockCookieStore.delete).toHaveBeenCalledWith('accessToken');
    expect(mockCookieStore.delete).toHaveBeenCalledWith('refreshToken');
  });
});

describe('/api/auth/logout', () => {
  beforeEach(() => {
    mockCookieStore.delete.mockReset();
  });

  it('should delete both token cookies and return success', async () => {
    const response = await logoutHandler();
    const body = await response.json();

    expect(response.status).toBe(200);
    expect(body.success).toBe(true);
    expect(mockCookieStore.delete).toHaveBeenCalledWith('accessToken');
    expect(mockCookieStore.delete).toHaveBeenCalledWith('refreshToken');
  });
});
