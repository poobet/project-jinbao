import type { Meta, StoryObj } from '@storybook/react';
import { RegisterForm } from './RegisterForm';

const meta: Meta<typeof RegisterForm> = {
  title: 'Components/RegisterForm',
  component: RegisterForm,
  tags: ['autodocs'],
  parameters: {
    layout: 'centered',
  },
  argTypes: {
    onSubmit: { action: 'submitted' },
    onLoginClick: { action: 'login clicked' },
    loading: { control: 'boolean' },
    error: { control: 'text' },
    successAwaitingApproval: { control: 'boolean' },
    successImmediate: { control: 'boolean' },
  },
};

export default meta;
type Story = StoryObj<typeof RegisterForm>;

/** Default idle state */
export const Default: Story = {
  args: {
    loading: false,
  },
};

/** Hover state */
export const Hover: Story = {
  args: {
    loading: false,
  },
  parameters: {
    pseudo: { hover: true },
  },
};

/** Focus visible — keyboard navigation */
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

/** Error — showing registration error */
export const Error: Story = {
  args: {
    loading: false,
    error: 'A user with this email already exists.',
  },
};

/** Success — awaiting administrator approval */
export const SuccessAwaitingApproval: Story = {
  args: {
    successAwaitingApproval: true,
  },
};

/** Success — account immediately active */
export const SuccessImmediate: Story = {
  args: {
    successImmediate: true,
  },
};
