import type { Meta, StoryObj } from '@storybook/react';
import { LoginForm } from './LoginForm';

const meta: Meta<typeof LoginForm> = {
  title: 'Components/LoginForm',
  component: LoginForm,
  tags: ['autodocs'],
  parameters: {
    layout: 'centered',
  },
  argTypes: {
    onSubmit: { action: 'submitted' },
    onRegisterClick: { action: 'register clicked' },
    loading: { control: 'boolean' },
    error: { control: 'text' },
    pendingApproval: { control: 'boolean' },
  },
};

export default meta;
type Story = StoryObj<typeof LoginForm>;

/** Default idle state */
export const Default: Story = {
  args: {
    loading: false,
  },
};

/** Hover state — interactive, user hovering over form */
export const Hover: Story = {
  args: {
    loading: false,
  },
  parameters: {
    pseudo: { hover: true },
  },
};

/** Focus visible — keyboard focus on inputs */
export const FocusVisible: Story = {
  args: {
    loading: false,
  },
  parameters: {
    pseudo: { focusVisible: true },
  },
};

/** Disabled — submit button disabled due to empty fields */
export const Disabled: Story = {
  args: {
    loading: false,
  },
};

/** Loading — form is submitting */
export const Loading: Story = {
  args: {
    loading: true,
  },
};

/** Error — showing authentication error message */
export const Error: Story = {
  args: {
    loading: false,
    error: 'Invalid email or password. Please try again.',
  },
};

/** Pending Approval — account awaiting admin approval */
export const PendingApproval: Story = {
  args: {
    pendingApproval: true,
  },
};
