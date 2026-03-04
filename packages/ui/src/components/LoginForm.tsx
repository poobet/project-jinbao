import React, { useState, type FormEvent, type KeyboardEvent } from 'react';
import { Button } from './Button';

export interface LoginFormProps {
  /** Called when form is submitted with email and password */
  onSubmit?: (data: { email: string; password: string }) => void;
  /** Whether the form is in a loading/submitting state */
  loading?: boolean;
  /** Error message to display */
  error?: string;
  /** Whether the user's account is pending approval */
  pendingApproval?: boolean;
  /** Callback when user clicks register link */
  onRegisterClick?: () => void;
}

/**
 * LoginForm — Storybook-documented login component.
 * Supports Default, Loading, Error, and PendingApproval states.
 * WCAG 2.1 AA: keyboard navigation, visible focus, contrast compliant.
 */
export const LoginForm: React.FC<LoginFormProps> = ({
  onSubmit,
  loading = false,
  error,
  pendingApproval = false,
  onRegisterClick,
}) => {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    if (!loading && onSubmit) {
      onSubmit({ email, password });
    }
  };

  if (pendingApproval) {
    return (
      <div
        role="status"
        className="mx-auto w-full max-w-md rounded-lg border border-yellow-300 bg-yellow-50 p-6 text-center"
      >
        <svg
          className="mx-auto mb-4 h-12 w-12 text-yellow-500"
          fill="none"
          viewBox="0 0 24 24"
          stroke="currentColor"
          aria-hidden="true"
        >
          <path
            strokeLinecap="round"
            strokeLinejoin="round"
            strokeWidth={2}
            d="M12 8v4m0 4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z"
          />
        </svg>
        <h2 className="mb-2 text-lg font-semibold text-yellow-800">Account Pending Approval</h2>
        <p className="text-sm text-yellow-700">
          Your account is awaiting administrator approval. You will be notified when your account is
          activated.
        </p>
      </div>
    );
  }

  return (
    <div className="mx-auto w-full max-w-md">
      <div className="rounded-lg border border-gray-200 bg-white p-8 shadow-sm">
        <h1 className="mb-6 text-center text-2xl font-bold text-gray-900">Sign In</h1>

        {error && (
          <div
            role="alert"
            className="mb-4 rounded-md border border-red-200 bg-red-50 p-3 text-sm text-red-700"
          >
            {error}
          </div>
        )}

        <form onSubmit={handleSubmit} noValidate>
          <div className="mb-4">
            <label htmlFor="login-email" className="mb-1 block text-sm font-medium text-gray-700">
              Email
            </label>
            <input
              id="login-email"
              type="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              disabled={loading}
              autoComplete="email"
              className="w-full rounded-md border border-gray-300 px-3 py-2 text-gray-900 placeholder-gray-400 focus:border-blue-500 focus:outline-none focus:ring-2 focus:ring-blue-500 disabled:opacity-60"
              placeholder="you@example.com"
            />
          </div>

          <div className="mb-6">
            <label
              htmlFor="login-password"
              className="mb-1 block text-sm font-medium text-gray-700"
            >
              Password
            </label>
            <input
              id="login-password"
              type="password"
              required
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              disabled={loading}
              autoComplete="current-password"
              className="w-full rounded-md border border-gray-300 px-3 py-2 text-gray-900 placeholder-gray-400 focus:border-blue-500 focus:outline-none focus:ring-2 focus:ring-blue-500 disabled:opacity-60"
              placeholder="••••••••"
            />
          </div>

          <Button
            label={loading ? 'Signing in…' : 'Sign In'}
            variant="primary"
            size="md"
            type="submit"
            loading={loading}
            disabled={!email || !password}
          />
        </form>

        {onRegisterClick && (
          <p className="mt-4 text-center text-sm text-gray-600">
            Don&apos;t have an account?{' '}
            <button
              type="button"
              onClick={onRegisterClick}
              className="font-medium text-blue-600 hover:text-blue-500 focus:outline-none focus:underline focus-visible:ring-2 focus-visible:ring-blue-500 focus-visible:rounded"
            >
              Register
            </button>
          </p>
        )}
      </div>
    </div>
  );
};
