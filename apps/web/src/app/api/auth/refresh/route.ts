import { NextResponse } from 'next/server';
import { cookies } from 'next/headers';
import { graphqlRequest } from '../../../../lib/apollo-client';

const REFRESH_TOKEN_MUTATION = `
  mutation RefreshToken($token: String!) {
    refreshToken(token: $token) {
      accessToken
      refreshToken
    }
  }
`;

interface RefreshData {
  refreshToken: {
    accessToken: string;
    refreshToken: string;
  };
}

export async function POST(): Promise<NextResponse> {
  try {
    const cookieStore = await cookies();
    const refreshTokenValue = cookieStore.get('refreshToken')?.value;

    if (!refreshTokenValue) {
      return NextResponse.json({ error: 'No refresh token found' }, { status: 401 });
    }

    const result = await graphqlRequest<RefreshData>(REFRESH_TOKEN_MUTATION, {
      token: refreshTokenValue,
    });

    if (result.errors?.length) {
      // Clear invalid cookies
      cookieStore.delete('accessToken');
      cookieStore.delete('refreshToken');
      return NextResponse.json(
        { error: result.errors[0]?.message || 'Token refresh failed' },
        { status: 401 },
      );
    }

    if (!result.data) {
      return NextResponse.json({ error: 'No data returned' }, { status: 500 });
    }

    const { accessToken, refreshToken } = result.data.refreshToken;

    cookieStore.set('accessToken', accessToken, {
      httpOnly: true,
      secure: process.env['NODE_ENV'] === 'production',
      sameSite: 'lax',
      path: '/',
      maxAge: 30 * 60,
    });

    cookieStore.set('refreshToken', refreshToken, {
      httpOnly: true,
      secure: process.env['NODE_ENV'] === 'production',
      sameSite: 'lax',
      path: '/',
      maxAge: 7 * 24 * 60 * 60,
    });

    return NextResponse.json({ success: true });
  } catch {
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
  }
}
