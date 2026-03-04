import type { Meta, StoryObj } from '@storybook/react';
import { Button } from './Button';

const meta: Meta<typeof Button> = {
  title: 'Components/Button',
  component: Button,
  tags: ['autodocs'],
  argTypes: {
    variant: {
      control: 'select',
      options: ['primary', 'secondary', 'danger'],
      description: 'Visual style variant of the button',
    },
    size: {
      control: 'select',
      options: ['sm', 'md', 'lg'],
      description: 'Size variant of the button',
    },
    disabled: {
      control: 'boolean',
      description: 'Disables the button interaction',
    },
    loading: {
      control: 'boolean',
      description: 'Shows spinner and blocks interaction',
    },
    onClick: { action: 'clicked' },
  },
};

export default meta;
type Story = StoryObj<typeof Button>;

/** Default primary button */
export const Default: Story = {
  args: {
    label: 'Click Me',
    variant: 'primary',
    size: 'md',
  },
};

/** Secondary style variant */
export const Secondary: Story = {
  args: {
    label: 'Cancel',
    variant: 'secondary',
    size: 'md',
  },
};

/** Danger style for destructive actions */
export const Danger: Story = {
  args: {
    label: 'Delete',
    variant: 'danger',
    size: 'md',
  },
};

/** Disabled state — no interaction possible */
export const Disabled: Story = {
  args: {
    label: 'Unavailable',
    variant: 'primary',
    size: 'md',
    disabled: true,
  },
};

/** Loading state — shows spinner, blocks click */
export const Loading: Story = {
  args: {
    label: 'Saving...',
    variant: 'primary',
    size: 'md',
    loading: true,
  },
};

/** Small size variant */
export const Small: Story = {
  args: {
    label: 'Small',
    variant: 'primary',
    size: 'sm',
  },
};

/** Large size variant */
export const Large: Story = {
  args: {
    label: 'Large',
    variant: 'primary',
    size: 'lg',
  },
};
