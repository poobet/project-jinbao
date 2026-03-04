const GATEWAY_URL = process.env['NEXT_PUBLIC_GATEWAY_URL'] || 'http://localhost:3001/graphql';

interface GraphQLResponse<T> {
  data?: T;
  errors?: Array<{ message: string; extensions?: Record<string, unknown> }>;
}

/**
 * Lightweight GraphQL client for server-side BFF routes.
 * No Apollo Client needed — Next.js API routes call the gateway directly.
 */
export async function graphqlRequest<T>(
  query: string,
  variables?: Record<string, unknown>,
  accessToken?: string,
): Promise<GraphQLResponse<T>> {
  const headers: Record<string, string> = {
    'Content-Type': 'application/json',
  };

  if (accessToken) {
    headers['Authorization'] = `Bearer ${accessToken}`;
  }

  const response = await fetch(GATEWAY_URL, {
    method: 'POST',
    headers,
    body: JSON.stringify({ query, variables }),
    cache: 'no-store',
  });

  return response.json() as Promise<GraphQLResponse<T>>;
}
