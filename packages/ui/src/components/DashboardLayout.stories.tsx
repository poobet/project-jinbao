import React from 'react';
import type { Meta, StoryObj } from '@storybook/react';
import { DashboardLayout } from './DashboardLayout';
import type { NavItem } from './Sidebar';

const sampleNavItems: NavItem[] = [
  { key: 'dashboard', label: 'Dashboard', href: '/dashboard' },
  { key: 'users', label: 'Users', href: '/users' },
  { key: 'roles', label: 'Roles', href: '/roles' },
  { key: 'settings', label: 'Settings', href: '/settings' },
];

const meta: Meta<typeof DashboardLayout> = {
  title: 'Components/DashboardLayout',
  component: DashboardLayout,
  tags: ['autodocs'],
  parameters: {
    layout: 'fullscreen',
  },
};

export default meta;
type Story = StoryObj<typeof DashboardLayout>;

/** Default expanded layout */
export const Default: Story = {
  args: {
    topBar: {
      displayName: 'John Doe',
    },
    sidebar: {
      navItems: sampleNavItems,
      activePath: '/dashboard',
      collapsed: false,
    },
    children: (
      <div className="rounded-lg bg-white p-6 shadow-sm">
        <h2 className="text-xl font-semibold text-gray-900">Dashboard</h2>
        <p className="mt-2 text-gray-600">Welcome to the dashboard content area.</p>
      </div>
    ),
  },
};

/** Sidebar collapsed */
export const SidebarCollapsed: Story = {
  args: {
    topBar: {
      displayName: 'John Doe',
    },
    sidebar: {
      navItems: sampleNavItems,
      activePath: '/dashboard',
      collapsed: true,
    },
    children: (
      <div className="rounded-lg bg-white p-6 shadow-sm">
        <h2 className="text-xl font-semibold text-gray-900">Dashboard</h2>
        <p className="mt-2 text-gray-600">Sidebar is collapsed.</p>
      </div>
    ),
  },
};
