import React from 'react';
import { TopBar, type TopBarProps } from './TopBar';
import { Sidebar, type SidebarProps } from './Sidebar';

export interface DashboardLayoutProps {
  /** TopBar configuration */
  topBar: TopBarProps;
  /** Sidebar configuration */
  sidebar: SidebarProps;
  /** Main content */
  children: React.ReactNode;
}

/**
 * DashboardLayout — Composed layout with TopBar + Sidebar + content area.
 * Uses CSS Grid for responsive layout. Storybook-documented.
 * Includes skip-to-content link for WCAG 2.4.1 (Bypass Blocks).
 */
export const DashboardLayout: React.FC<DashboardLayoutProps> = ({ topBar, sidebar, children }) => {
  return (
    <div className="flex h-screen flex-col overflow-hidden">
      <a
        href="#main-content"
        className="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-50 focus:rounded-md focus:bg-blue-600 focus:px-4 focus:py-2 focus:text-white focus:ring-2 focus:ring-blue-500 focus:ring-offset-2"
      >
        Skip to content
      </a>
      <TopBar {...topBar} />
      <div className="flex flex-1 overflow-hidden">
        <Sidebar {...sidebar} />
        <main id="main-content" aria-label="Main content" className="flex-1 overflow-y-auto bg-gray-100 p-6">
          {children}
        </main>
      </div>
    </div>
  );
};
