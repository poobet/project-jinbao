/**
 * Page-level tests for /login and /register pages.
 *
 * Tests rendering, form submission, error handling, and navigation.
 */

import React from 'react';
import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import '@testing-library/jest-dom';

// ── Mock next/navigation ─────────────────────────────────────────────
const mockPush = jest.fn();
const mockPathname = '/login';
jest.mock('next/navigation', () => ({
  useRouter: () => ({
    push: mockPush,
    replace: jest.fn(),
    back: jest.fn(),
    forward: jest.fn(),
    refresh: jest.fn(),
    prefetch: jest.fn(),
  }),
  usePathname: () => mockPathname,
}));

// ── Mock graphqlRequest for register page ────────────────────────────
const mockGraphqlRequest = jest.fn();
jest.mock('../../lib/apollo-client', () => ({
  graphqlRequest: mockGraphqlRequest,
}));

// ── Mock global fetch for login page BFF calls ───────────────────────
const mockFetch = jest.fn();
global.fetch = mockFetch;

import LoginPage from '../login/page';
import RegisterPage from '../register/page';

describe('LoginPage (/login)', () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  it('should render the login form with email and password fields', () => {
    render(<LoginPage />);

    expect(screen.getByLabelText(/email/i)).toBeInTheDocument();
    expect(screen.getByLabelText(/password/i)).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /sign in|log in|login/i })).toBeInTheDocument();
  });

  it('should call BFF /api/auth/login and redirect to /dashboard on success', async () => {
    const user = userEvent.setup();
    mockFetch.mockResolvedValueOnce({
      ok: true,
      json: () => Promise.resolve({ success: true, passwordExpired: false }),
    });

    render(<LoginPage />);

    await user.type(screen.getByLabelText(/email/i), 'user@test.com');
    await user.type(screen.getByLabelText(/password/i), 'Str0ngP@ss');
    await user.click(screen.getByRole('button', { name: /sign in|log in|login/i }));

    await waitFor(() => {
      expect(mockFetch).toHaveBeenCalledWith('/api/auth/login', expect.objectContaining({
        method: 'POST',
        body: JSON.stringify({ email: 'user@test.com', password: 'Str0ngP@ss' }),
      }));
    });

    await waitFor(() => {
      expect(mockPush).toHaveBeenCalledWith('/dashboard');
    });
  });

  it('should redirect to /change-password when passwordExpired is true', async () => {
    const user = userEvent.setup();
    mockFetch.mockResolvedValueOnce({
      ok: true,
      json: () => Promise.resolve({ success: true, passwordExpired: true }),
    });

    render(<LoginPage />);

    await user.type(screen.getByLabelText(/email/i), 'admin@test.com');
    await user.type(screen.getByLabelText(/password/i), 'TempPass1!');
    await user.click(screen.getByRole('button', { name: /sign in|log in|login/i }));

    await waitFor(() => {
      expect(mockPush).toHaveBeenCalledWith('/change-password');
    });
  });

  it('should display error message on login failure', async () => {
    const user = userEvent.setup();
    mockFetch.mockResolvedValueOnce({
      ok: false,
      json: () => Promise.resolve({ error: 'Invalid credentials', code: 'INVALID_CREDENTIALS' }),
    });

    render(<LoginPage />);

    await user.type(screen.getByLabelText(/email/i), 'bad@test.com');
    await user.type(screen.getByLabelText(/password/i), 'wrong');
    await user.click(screen.getByRole('button', { name: /sign in|log in|login/i }));

    await waitFor(() => {
      expect(screen.getByText(/invalid credentials/i)).toBeInTheDocument();
    });
  });

  it('should show pending approval state for ACCOUNT_PENDING_APPROVAL code', async () => {
    const user = userEvent.setup();
    mockFetch.mockResolvedValueOnce({
      ok: false,
      json: () => Promise.resolve({ error: 'Account pending approval', code: 'ACCOUNT_PENDING_APPROVAL' }),
    });

    render(<LoginPage />);

    await user.type(screen.getByLabelText(/email/i), 'pending@test.com');
    await user.type(screen.getByLabelText(/password/i), 'Pass1!');
    await user.click(screen.getByRole('button', { name: /sign in|log in|login/i }));

    await waitFor(() => {
      // The LoginForm component should show a pending approval message
      expect(screen.getByRole('heading', { name: /pending/i })).toBeInTheDocument();
    });
  });

  it('should navigate to /register when register link is clicked', async () => {
    const user = userEvent.setup();
    render(<LoginPage />);

    const registerLink = screen.getByText(/register|sign up|create account/i);
    await user.click(registerLink);

    expect(mockPush).toHaveBeenCalledWith('/register');
  });
});

describe('RegisterPage (/register)', () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  it('should render the register form with all required fields', () => {
    render(<RegisterPage />);

    expect(screen.getByLabelText(/first name/i)).toBeInTheDocument();
    expect(screen.getByLabelText(/last name/i)).toBeInTheDocument();
    expect(screen.getByLabelText(/username/i)).toBeInTheDocument();
    expect(screen.getByLabelText(/email/i)).toBeInTheDocument();
    expect(screen.getByLabelText(/password/i)).toBeInTheDocument();
  });

  it('should show success-awaiting-approval state when registration requires approval', async () => {
    const user = userEvent.setup();
    mockGraphqlRequest.mockResolvedValueOnce({
      data: {
        register: { success: true, message: 'Registered', requiresApproval: true },
      },
    });

    render(<RegisterPage />);

    await user.type(screen.getByLabelText(/first name/i), 'Alice');
    await user.type(screen.getByLabelText(/last name/i), 'Smith');
    await user.type(screen.getByLabelText(/username/i), 'alice');
    await user.type(screen.getByLabelText(/email/i), 'alice@test.com');
    await user.type(screen.getByLabelText(/password/i), 'Str0ngP@ss!');
    await user.click(screen.getByRole('button', { name: /register|sign up|create account/i }));

    await waitFor(() => {
      expect(screen.getByText(/approval|review|pending/i)).toBeInTheDocument();
    });
  });

  it('should show success-immediate state when no approval is required', async () => {
    const user = userEvent.setup();
    mockGraphqlRequest.mockResolvedValueOnce({
      data: {
        register: { success: true, message: 'Registered', requiresApproval: false },
      },
    });

    render(<RegisterPage />);

    await user.type(screen.getByLabelText(/first name/i), 'Bob');
    await user.type(screen.getByLabelText(/last name/i), 'Jones');
    await user.type(screen.getByLabelText(/username/i), 'bob');
    await user.type(screen.getByLabelText(/email/i), 'bob@test.com');
    await user.type(screen.getByLabelText(/password/i), 'Str0ngP@ss!');
    await user.click(screen.getByRole('button', { name: /register|sign up|create account/i }));

    await waitFor(() => {
      expect(screen.getByText(/success|account created|registered/i)).toBeInTheDocument();
    });
  });

  it('should display error message on registration failure', async () => {
    const user = userEvent.setup();
    mockGraphqlRequest.mockResolvedValueOnce({
      errors: [{ message: 'Username already exists' }],
    });

    render(<RegisterPage />);

    await user.type(screen.getByLabelText(/first name/i), 'Dup');
    await user.type(screen.getByLabelText(/last name/i), 'User');
    await user.type(screen.getByLabelText(/username/i), 'existing');
    await user.type(screen.getByLabelText(/email/i), 'dup@test.com');
    await user.type(screen.getByLabelText(/password/i), 'Str0ngP@ss!');
    await user.click(screen.getByRole('button', { name: /register|sign up|create account/i }));

    await waitFor(() => {
      expect(screen.getByText(/username already exists/i)).toBeInTheDocument();
    });
  });

  it('should navigate to /login when login link is clicked', async () => {
    const user = userEvent.setup();
    render(<RegisterPage />);

    const loginLink = screen.getByRole('button', { name: /sign in/i });
    await user.click(loginLink);

    expect(mockPush).toHaveBeenCalledWith('/login');
  });
});
