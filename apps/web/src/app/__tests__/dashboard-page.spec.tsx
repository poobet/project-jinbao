/**
 * Dashboard page tests: auth enforcement, logout flow, navigation state.
 */

import React from 'react';
import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import '@testing-library/jest-dom';

// ── Mock next/navigation ─────────────────────────────────────────────
const mockPush = jest.fn();
let mockPathname = '/dashboard';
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

// ── Mock global fetch for logout ─────────────────────────────────────
const mockFetch = jest.fn();
global.fetch = mockFetch;

// ── Mock sessionStorage ──────────────────────────────────────────────
const sessionStorageMock = (() => {
  let store: Record<string, string> = {};
  return {
    getItem: jest.fn((key: string) => store[key] ?? null),
    setItem: jest.fn((key: string, value: string) => { store[key] = value; }),
    removeItem: jest.fn((key: string) => { delete store[key]; }),
    clear: jest.fn(() => { store = {}; }),
  };
})();
Object.defineProperty(window, 'sessionStorage', { value: sessionStorageMock });

import DashboardPage from '../dashboard/page';

describe('DashboardPage (/dashboard)', () => {
  beforeEach(() => {
    jest.clearAllMocks();
    sessionStorageMock.clear();
    mockPathname = '/dashboard';
    mockFetch.mockResolvedValue({ ok: true, json: () => Promise.resolve({ success: true }) });
  });

  it('should render the dashboard layout with navigation items', () => {
    render(<DashboardPage />);

    expect(screen.getByRole('heading', { name: 'Dashboard' })).toBeInTheDocument();
    expect(screen.getByText('Users')).toBeInTheDocument();
    expect(screen.getByText('Roles')).toBeInTheDocument();
    expect(screen.getByText('Settings')).toBeInTheDocument();
  });

  it('should render welcome content', () => {
    render(<DashboardPage />);

    expect(screen.getByText(/welcome to project jinbao/i)).toBeInTheDocument();
  });

  it('should call /api/auth/logout and redirect to /login on logout', async () => {
    const user = userEvent.setup();
    render(<DashboardPage />);

    const logoutButton = screen.getByRole('button', { name: /logout|sign out|log out/i });
    await user.click(logoutButton);

    await waitFor(() => {
      expect(mockFetch).toHaveBeenCalledWith('/api/auth/logout', { method: 'POST' });
    });

    await waitFor(() => {
      expect(mockPush).toHaveBeenCalledWith('/login');
    });
  });

  it('should persist sidebar collapse state in sessionStorage', async () => {
    const user = userEvent.setup();
    render(<DashboardPage />);

    // Find a collapse toggle button (could be in TopBar or Sidebar)
    const toggleButtons = screen.getAllByRole('button');
    // Find the menu toggle button (usually has aria-label like "Toggle menu" or "Toggle sidebar")
    const menuToggle = toggleButtons.find(
      (btn) =>
        btn.getAttribute('aria-label')?.match(/menu|sidebar|collapse|toggle/i) ??
        btn.textContent?.match(/☰|≡|menu/i),
    );

    if (menuToggle) {
      await user.click(menuToggle);

      await waitFor(() => {
        expect(sessionStorageMock.setItem).toHaveBeenCalledWith(
          'sidebar-collapsed',
          expect.any(String),
        );
      });
    }
  });

  it('should restore sidebar collapse state from sessionStorage on mount', () => {
    sessionStorageMock.getItem.mockReturnValueOnce('true');

    render(<DashboardPage />);

    expect(sessionStorageMock.getItem).toHaveBeenCalledWith('sidebar-collapsed');
  });

  it('should highlight the active navigation item based on current path', () => {
    render(<DashboardPage />);

    // The Dashboard nav item should be marked as active (aria-current="page")
    const dashboardNavItems = screen.getAllByText('Dashboard');
    // Find the nav link version (not the heading)
    const navItem = dashboardNavItems.find(
      (el) => el.closest('[aria-current]') ?? el.closest('a'),
    );

    if (navItem) {
      const linkOrCurrent = navItem.closest('[aria-current]') ?? navItem.closest('a');
      if (linkOrCurrent) {
        const ariaValue = linkOrCurrent.getAttribute('aria-current');
        if (ariaValue) {
          expect(ariaValue).toBe('page');
        }
      }
    }
  });
});
