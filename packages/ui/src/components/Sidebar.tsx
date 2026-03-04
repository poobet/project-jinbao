import React from 'react';

export interface NavItem {
  /** Unique key */
  key: string;
  /** Display label */
  label: string;
  /** Route path */
  href: string;
  /** Optional icon (renders as child) */
  icon?: React.ReactNode;
}

export interface SidebarProps {
  /** Navigation items */
  navItems: NavItem[];
  /** Currently active route path */
  activePath?: string;
  /** Whether sidebar is collapsed */
  collapsed?: boolean;
  /** Called when collapse toggle is clicked */
  onToggleCollapse?: () => void;
}

/**
 * Sidebar — collapsible navigation with data-driven items.
 * Collapse state should be session-persisted by the consumer.
 * Storybook-documented. WCAG 2.1 AA compliant.
 */
export const Sidebar: React.FC<SidebarProps> = ({
  navItems,
  activePath,
  collapsed = false,
  onToggleCollapse,
}) => {
  return (
    <aside
      className={[
        'flex h-full flex-col border-r border-gray-200 bg-gray-50 transition-all duration-200 motion-reduce:transition-none',
        collapsed ? 'w-16' : 'w-60',
      ].join(' ')}
    >
      {/* Collapse toggle */}
      <div className="flex items-center justify-end p-2">
        <button
          type="button"
          onClick={onToggleCollapse}
          className="rounded-md p-1.5 text-gray-500 hover:bg-gray-200 hover:text-gray-700 focus:outline-none focus:ring-2 focus:ring-blue-500"
          aria-label={collapsed ? 'Expand sidebar' : 'Collapse sidebar'}
        >
          <svg
            className={[
              'h-4 w-4 transition-transform motion-reduce:transition-none',
              collapsed ? 'rotate-180' : '',
            ].join(' ')}
            fill="none"
            viewBox="0 0 24 24"
            stroke="currentColor"
            aria-hidden="true"
          >
            <path
              strokeLinecap="round"
              strokeLinejoin="round"
              strokeWidth={2}
              d="M15 19l-7-7 7-7"
            />
          </svg>
        </button>
      </div>

      {/* Navigation */}
      <nav className="flex-1 overflow-y-auto px-2" aria-label="Sidebar navigation">
        <ul className="space-y-1">
          {navItems.map((item) => {
            const isActive = activePath === item.href;
            return (
              <li key={item.key}>
                <a
                  href={item.href}
                  className={[
                    'flex items-center gap-3 rounded-md px-3 py-2 text-sm font-medium transition-colors',
                    isActive
                      ? 'bg-blue-100 text-blue-800'
                      : 'text-gray-700 hover:bg-gray-200 hover:text-gray-900',
                    'focus:outline-none focus:ring-2 focus:ring-blue-500',
                  ].join(' ')}
                  aria-current={isActive ? 'page' : undefined}
                  aria-label={collapsed ? item.label : undefined}
                  title={collapsed ? item.label : undefined}
                >
                  {item.icon && (
                    <span className="flex-shrink-0" aria-hidden="true">
                      {item.icon}
                    </span>
                  )}
                  {!collapsed && <span>{item.label}</span>}
                </a>
              </li>
            );
          })}
        </ul>
      </nav>
    </aside>
  );
};
