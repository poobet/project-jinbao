import React from 'react';

export interface TopBarProps {
  /** User's display name (firstName preferred, username fallback) */
  displayName?: string;
  /** Whether user data is still loading */
  loading?: boolean;
  /** Called when logout button is clicked */
  onLogout?: () => void;
  /** Called when mobile menu toggle is clicked */
  onMenuToggle?: () => void;
}

/**
 * TopBar — application header with user name display and logout action.
 * Storybook-documented. WCAG 2.1 AA compliant.
 */
export const TopBar: React.FC<TopBarProps> = ({
  displayName,
  loading = false,
  onLogout,
  onMenuToggle,
}) => {
  return (
    <header
      className="flex h-16 items-center justify-between border-b border-gray-200 bg-white px-4 shadow-sm"
      aria-label="Application header"
    >
      <div className="flex items-center gap-3">
        {/* Mobile menu toggle */}
        <button
          type="button"
          onClick={onMenuToggle}
          className="rounded-md p-2 text-gray-500 hover:bg-gray-100 hover:text-gray-700 focus:outline-none focus:ring-2 focus:ring-blue-500 lg:hidden"
          aria-label="Toggle sidebar"
        >
          <svg
            className="h-5 w-5"
            fill="none"
            viewBox="0 0 24 24"
            stroke="currentColor"
            aria-hidden="true"
          >
            <path
              strokeLinecap="round"
              strokeLinejoin="round"
              strokeWidth={2}
              d="M4 6h16M4 12h16M4 18h16"
            />
          </svg>
        </button>

        <span className="text-lg font-semibold text-gray-900">Project Jinbao</span>
      </div>

      <div className="flex items-center gap-4">
        {loading ? (
          <div
            className="h-4 w-24 animate-pulse motion-reduce:animate-none rounded bg-gray-200"
            role="status"
            aria-label="Loading user info"
          />
        ) : (
          displayName && <span className="text-sm font-medium text-gray-700">{displayName}</span>
        )}

        <button
          type="button"
          onClick={onLogout}
          className="rounded-md px-3 py-1.5 text-sm font-medium text-gray-600 hover:bg-gray-100 hover:text-gray-900 focus:outline-none focus:ring-2 focus:ring-blue-500"
        >
          Logout
        </button>
      </div>
    </header>
  );
};
