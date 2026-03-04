'use client';

import { useState, type ReactElement } from 'react';
import { useRouter } from 'next/navigation';
import { LoginForm } from '@project-jinbao/ui';

interface LoginApiResponse {
  code?: string;
  error?: string;
  passwordExpired?: boolean;
}

export default function LoginPage(): ReactElement {
  const router = useRouter();
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | undefined>();
  const [pendingApproval, setPendingApproval] = useState(false);

  const handleSubmit = async (data: { email: string; password: string }): Promise<void> => {
    setLoading(true);
    setError(undefined);

    try {
      const response = await fetch('/api/auth/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(data),
      });

      const result = (await response.json()) as LoginApiResponse;

      if (!response.ok) {
        if (result.code === 'ACCOUNT_PENDING_APPROVAL') {
          setPendingApproval(true);
          return;
        }
        setError(result.error ?? 'Login failed. Please try again.');
        return;
      }

      if (result.passwordExpired) {
        router.push('/change-password');
      } else {
        router.push('/dashboard');
      }
    } catch {
      setError('An unexpected error occurred. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <main className="flex min-h-screen items-center justify-center bg-gray-50 px-4">
      <LoginForm
        onSubmit={(data) => void handleSubmit(data)}
        loading={loading}
        error={error}
        pendingApproval={pendingApproval}
        onRegisterClick={() => router.push('/register')}
      />
    </main>
  );
}
