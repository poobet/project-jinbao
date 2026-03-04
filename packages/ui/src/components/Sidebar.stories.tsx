import React from 'react';
import type { Meta, StoryObj } from '@storybook/react';
import { Sidebar, type NavItem } from './Sidebar';

const sampleNavItems: NavItem[] = [
  { key: 'dashboard', label: 'Dashboard', href: '/dashboard' },
  { key: 'users', label: 'Users', href: '/users' },
  { key: 'roles', label: 'Roles', href: '/roles' },
  { key: 'settings', label: 'Settings', href: '/settings' },
];

const meta: Meta<typeof Sidebar> = {
  title: 'Components/Sidebar',
  component: Sidebar,
  tags: ['autodocs'],
  parameters: {
    layout: 'fullscreen',
  },
  decorators: [
    (Story) => (
      <div style={{ height: '400px', display: 'flex' }}>
        <Story />
      </div>
    ),
  ],
  argTypes: {
    onToggleCollapse: { action: 'toggle collapse' },
    collapsed: { control: 'boolean' },
    activePath: { control: 'text' },
  },
};

export default meta;
type Story = StoryObj<typeof Sidebar>;

/** Expanded sidebar with navigation items */
export const Expanded: Story = {
  args: {
    navItems: sampleNavItems,
    activePath: '/dashboard',
    collapsed: false,
  },
};

/** Collapsed sidebar — only icons visible */
export const Collapsed: Story = {
  args: {
    navItems: sampleNavItems,
    activePath: '/dashboard',
    collapsed: true,
  },
};

/** Active link highlighting */
export const ActiveLink: Story = {
  args: {
    navItems: sampleNavItems,
    activePath: '/users',
    collapsed: false,
  },
};

/** Empty navigation */
export const Empty: Story = {
  args: {
    navItems: [],
    collapsed: false,
  },
};
