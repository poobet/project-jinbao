import React, { useState, type FormEvent } from 'react';
import { Button } from './Button';

export interface RegisterFormProps {
  /** Called when form is submitted */
  onSubmit?: (data: {
    username: string;
    email: string;
    password: string;
    firstName: string;
    lastName: string;
  }) => void;
  /** Whether the form is in a loading/submitting state */
  loading?: boolean;
  /** Error message to display */
  error?: string;
  /** Success state — registration completed, awaiting approval */
  successAwaitingApproval?: boolean;
  /** Success state — registration completed, immediately active */
  successImmediate?: boolean;
  /** Callback when user clicks login link */
  onLoginClick?: () => void;
}

/**
 * RegisterForm — Storybook-documented registration component.
 * Supports Default, Loading, Error, SuccessAwaitingApproval, and SuccessImmediate states.
 * WCAG 2.1 AA: keyboard navigation, visible focus, contrast compliant.
 */
export const RegisterForm: React.FC<RegisterFormProps> = ({
  onSubmit,
  loading = false,
  error,
  successAwaitingApproval = false,
  successImmediate = false,
  onLoginClick,
}) => {
  const [username, setUsername] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [firstName, setFirstName] = useState('');
  const [lastName, setLastName] = useState('');

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    if (!loading && onSubmit) {
      onSubmit({ username, email, password, firstName, lastName });
    }
  };

  if (successAwaitingApproval) {
    return (
      <div
        role="status"
        className="mx-auto w-full max-w-md rounded-lg border border-green-300 bg-green-50 p-6 text-center"
      >
        <svg
          className="mx-auto mb-4 h-12 w-12 text-green-500"
          fill="none"
          viewBox="0 0 24 24"
          stroke="currentColor"
          aria-hidden="true"
        >
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" />
        </svg>
        <h2 className="mb-2 text-lg font-semibold text-green-800">Registration Submitted</h2>
        <p className="text-sm text-green-700">
          Your account has been created and is awaiting administrator approval. You will be notified
          when your account is activated.
        </p>
        {onLoginClick && (
          <button
            type="button"
            onClick={onLoginClick}
            className="mt-4 font-medium text-blue-600 hover:text-blue-500 focus:outline-none focus:underline focus-visible:ring-2 focus-visible:ring-blue-500 focus-visible:rounded"
          >
            Back to Login
          </button>
        )}
      </div>
    );
  }

  if (successImmediate) {
    return (
      <div
        role="status"
        className="mx-auto w-full max-w-md rounded-lg border border-green-300 bg-green-50 p-6 text-center"
      >
        <svg
          className="mx-auto mb-4 h-12 w-12 text-green-500"
          fill="none"
          viewBox="0 0 24 24"
          stroke="currentColor"
          aria-hidden="true"
        >
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" />
        </svg>
        <h2 className="mb-2 text-lg font-semibold text-green-800">Registration Successful</h2>
        <p className="text-sm text-green-700">Your account is active. You can now sign in.</p>
        {onLoginClick && (
          <button
            type="button"
            onClick={onLoginClick}
            className="mt-4 font-medium text-blue-600 hover:text-blue-500 focus:outline-none focus:underline focus-visible:ring-2 focus-visible:ring-blue-500 focus-visible:rounded"
          >
            Sign In
          </button>
        )}
      </div>
    );
  }

  const isFormValid = username && email && password && firstName && lastName;

  return (
    <div className="mx-auto w-full max-w-md">
      <div className="rounded-lg border border-gray-200 bg-white p-8 shadow-sm">
        <h1 className="mb-6 text-center text-2xl font-bold text-gray-900">Create Account</h1>

        {error && (
          <div
            role="alert"
            className="mb-4 rounded-md border border-red-200 bg-red-50 p-3 text-sm text-red-700"
          >
            {error}
          </div>
        )}

        <form onSubmit={handleSubmit} noValidate>
          <div className="mb-4 grid grid-cols-2 gap-4">
            <div>
              <label
                htmlFor="reg-firstName"
                className="mb-1 block text-sm font-medium text-gray-700"
              >
                First Name
              </label>
              <input
                id="reg-firstName"
                type="text"
                required
                value={firstName}
                onChange={(e) => setFirstName(e.target.value)}
                disabled={loading}
                autoComplete="given-name"
                className="w-full rounded-md border border-gray-300 px-3 py-2 text-gray-900 placeholder-gray-400 focus:border-blue-500 focus:outline-none focus:ring-2 focus:ring-blue-500 disabled:opacity-60"
              />
            </div>
            <div>
              <label
                htmlFor="reg-lastName"
                className="mb-1 block text-sm font-medium text-gray-700"
              >
                Last Name
              </label>
              <input
                id="reg-lastName"
                type="text"
                required
                value={lastName}
                onChange={(e) => setLastName(e.target.value)}
                disabled={loading}
                autoComplete="family-name"
                className="w-full rounded-md border border-gray-300 px-3 py-2 text-gray-900 placeholder-gray-400 focus:border-blue-500 focus:outline-none focus:ring-2 focus:ring-blue-500 disabled:opacity-60"
              />
            </div>
          </div>

          <div className="mb-4">
            <label htmlFor="reg-username" className="mb-1 block text-sm font-medium text-gray-700">
              Username
            </label>
            <input
              id="reg-username"
              type="text"
              required
              value={username}
              onChange={(e) => setUsername(e.target.value)}
              disabled={loading}
              autoComplete="username"
              className="w-full rounded-md border border-gray-300 px-3 py-2 text-gray-900 placeholder-gray-400 focus:border-blue-500 focus:outline-none focus:ring-2 focus:ring-blue-500 disabled:opacity-60"
            />
          </div>

          <div className="mb-4">
            <label htmlFor="reg-email" className="mb-1 block text-sm font-medium text-gray-700">
              Email
            </label>
            <input
              id="reg-email"
              type="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              disabled={loading}
              autoComplete="email"
              className="w-full rounded-md border border-gray-300 px-3 py-2 text-gray-900 placeholder-gray-400 focus:border-blue-500 focus:outline-none focus:ring-2 focus:ring-blue-500 disabled:opacity-60"
            />
          </div>

          <div className="mb-6">
            <label htmlFor="reg-password" className="mb-1 block text-sm font-medium text-gray-700">
              Password
            </label>
            <input
              id="reg-password"
              type="password"
              required
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              disabled={loading}
              autoComplete="new-password"
              className="w-full rounded-md border border-gray-300 px-3 py-2 text-gray-900 placeholder-gray-400 focus:border-blue-500 focus:outline-none focus:ring-2 focus:ring-blue-500 disabled:opacity-60"
              placeholder="Min 8 chars, 1 upper, 1 lower, 1 digit"
              aria-describedby="reg-password-hint"
            />
            <p id="reg-password-hint" className="mt-1 text-xs text-gray-500">
              Minimum 8 characters, 1 uppercase, 1 lowercase, 1 digit
            </p>
          </div>

          <Button
            label={loading ? 'Creating account…' : 'Create Account'}
            variant="primary"
            size="md"
            type="submit"
            loading={loading}
            disabled={!isFormValid}
          />
        </form>

        {onLoginClick && (
          <p className="mt-4 text-center text-sm text-gray-600">
            Already have an account?{' '}
            <button
              type="button"
              onClick={onLoginClick}
              className="font-medium text-blue-600 hover:text-blue-500 focus:outline-none focus:underline focus-visible:ring-2 focus-visible:ring-blue-500 focus-visible:rounded"
            >
              Sign In
            </button>
          </p>
        )}
      </div>
    </div>
  );
};
