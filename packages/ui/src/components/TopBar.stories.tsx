import type { Meta, StoryObj } from '@storybook/react';
import { TopBar } from './TopBar';

const meta: Meta<typeof TopBar> = {
  title: 'Components/TopBar',
  component: TopBar,
  tags: ['autodocs'],
  parameters: {
    layout: 'fullscreen',
  },
  argTypes: {
    onLogout: { action: 'logout clicked' },
    onMenuToggle: { action: 'menu toggled' },
    displayName: { control: 'text' },
    loading: { control: 'boolean' },
  },
};

export default meta;
type Story = StoryObj<typeof TopBar>;

/** Default with user name displayed */
export const Default: Story = {
  args: {
    displayName: 'John Doe',
    loading: false,
  },
};

/** Loading state — skeleton placeholder for user name */
export const Loading: Story = {
  args: {
    loading: true,
  },
};

/** Collapsed — mobile viewport */
export const Collapsed: Story = {
  args: {
    displayName: 'John Doe',
    loading: false,
  },
  parameters: {
    viewport: { defaultViewport: 'mobile1' },
  },
};

/** Username fallback — no first name available */
export const UsernameFallback: Story = {
  args: {
    displayName: 'johndoe',
    loading: false,
  },
};
