import { NextResponse } from 'next/server';
import { cookies } from 'next/headers';
import { graphqlRequest } from '../../../../lib/apollo-client';

const LOGIN_MUTATION = `
  mutation Login($input: LoginInput!) {
    login(input: $input) {
      accessToken
      refreshToken
      passwordExpired
    }
  }
`;

interface LoginData {
  login: {
    accessToken: string;
    refreshToken: string;
    passwordExpired: boolean;
  };
}

export async function POST(request: Request): Promise<NextResponse> {
  try {
    const body = (await request.json()) as { email: string; password: string };
    const { email, password } = body;

    if (!email || !password) {
      return NextResponse.json({ error: 'Email and password are required' }, { status: 400 });
    }

    const result = await graphqlRequest<LoginData>(LOGIN_MUTATION, {
      input: { email, password },
    });

    if (result.errors?.length) {
      const errorMessage = result.errors[0]?.message || 'Login failed';
      const errorCode = result.errors[0]?.extensions?.['code'] as string | undefined;
      return NextResponse.json({ error: errorMessage, code: errorCode }, { status: 401 });
    }

    if (!result.data) {
      return NextResponse.json({ error: 'No data returned' }, { status: 500 });
    }

    const { accessToken, refreshToken, passwordExpired } = result.data.login;

    // Set httpOnly cookies
    const cookieStore = await cookies();

    cookieStore.set('accessToken', accessToken, {
      httpOnly: true,
      secure: process.env['NODE_ENV'] === 'production',
      sameSite: 'lax',
      path: '/',
      maxAge: 30 * 60, // 30 minutes
    });

    cookieStore.set('refreshToken', refreshToken, {
      httpOnly: true,
      secure: process.env['NODE_ENV'] === 'production',
      sameSite: 'lax',
      path: '/',
      maxAge: 7 * 24 * 60 * 60, // 7 days
    });

    return NextResponse.json({ success: true, passwordExpired });
  } catch {
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
  }
}
