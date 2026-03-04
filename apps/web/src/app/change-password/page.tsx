'use client';

import { useState, type ReactElement } from 'react';
import { useRouter } from 'next/navigation';
import { Button } from '@project-jinbao/ui';

interface GqlResponse {
  data?: { changePassword?: { success: boolean } };
  errors?: Array<{ message: string }>;
}

export default function ChangePasswordPage(): ReactElement {
  const router = useRouter();
  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | undefined>();
  const [success, setSuccess] = useState(false);

  const handleSubmit = async (e: React.FormEvent): Promise<void> => {
    e.preventDefault();
    setLoading(true);
    setError(undefined);

    try {
      // Call gateway changePassword mutation via a BFF-style fetch
      const response = await fetch(
        process.env['NEXT_PUBLIC_GATEWAY_URL'] || 'http://localhost:3001/graphql',
        {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          credentials: 'include',
          body: JSON.stringify({
            query: `
              mutation ChangePassword($input: ChangePasswordInput!) {
                changePassword(input: $input) {
                  success
                }
              }
            `,
            variables: {
              input: { currentPassword, newPassword },
            },
          }),
        },
      );

      const result = (await response.json()) as GqlResponse;

      if (result.errors?.length) {
        setError(result.errors[0]?.message || 'Password change failed.');
        return;
      }

      setSuccess(true);
      // Re-login after password change since tokens were revoked
      setTimeout(() => router.push('/login'), 2000);
    } catch {
      setError('An unexpected error occurred. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <main className="flex min-h-screen items-center justify-center bg-gray-50 px-4">
      <div className="mx-auto w-full max-w-md">
        <div className="rounded-lg border border-gray-200 bg-white p-8 shadow-sm">
          <h1 className="mb-2 text-center text-2xl font-bold text-gray-900">Change Password</h1>
          <p className="mb-6 text-center text-sm text-gray-600">
            Your password has expired or needs to be changed.
          </p>

          {error && (
            <div
              role="alert"
              className="mb-4 rounded-md border border-red-200 bg-red-50 p-3 text-sm text-red-700"
            >
              {error}
            </div>
          )}

          {success ? (
            <div className="rounded-md border border-green-200 bg-green-50 p-4 text-center text-sm text-green-700">
              Password changed successfully. Redirecting to login…
            </div>
          ) : (
            <form onSubmit={(e) => void handleSubmit(e)} noValidate>
              <div className="mb-4">
                <label
                  htmlFor="current-password"
                  className="mb-1 block text-sm font-medium text-gray-700"
                >
                  Current Password
                </label>
                <input
                  id="current-password"
                  type="password"
                  required
                  value={currentPassword}
                  onChange={(e) => setCurrentPassword(e.target.value)}
                  disabled={loading}
                  autoComplete="current-password"
                  className="w-full rounded-md border border-gray-300 px-3 py-2 text-gray-900 placeholder-gray-400 focus:border-blue-500 focus:outline-none focus:ring-2 focus:ring-blue-500 disabled:opacity-60"
                />
              </div>

              <div className="mb-6">
                <label
                  htmlFor="new-password"
                  className="mb-1 block text-sm font-medium text-gray-700"
                >
                  New Password
                </label>
                <input
                  id="new-password"
                  type="password"
                  required
                  value={newPassword}
                  onChange={(e) => setNewPassword(e.target.value)}
                  disabled={loading}
                  autoComplete="new-password"
                  className="w-full rounded-md border border-gray-300 px-3 py-2 text-gray-900 placeholder-gray-400 focus:border-blue-500 focus:outline-none focus:ring-2 focus:ring-blue-500 disabled:opacity-60"
                  placeholder="Min 8 chars, 1 upper, 1 lower, 1 digit"
                />
              </div>

              <Button
                label={loading ? 'Changing…' : 'Change Password'}
                variant="primary"
                size="md"
                type="submit"
                loading={loading}
                disabled={!currentPassword || !newPassword}
              />
            </form>
          )}
        </div>
      </div>
    </main>
  );
}
