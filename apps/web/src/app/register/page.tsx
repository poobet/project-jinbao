'use client';

import { useState, type ReactElement } from 'react';
import { useRouter } from 'next/navigation';
import { RegisterForm } from '@project-jinbao/ui';
import { graphqlRequest } from '../../lib/apollo-client';

const REGISTER_MUTATION = `
  mutation Register($input: RegisterInput!) {
    register(input: $input) {
      success
      message
      requiresApproval
    }
  }
`;

interface RegisterData {
  register: {
    success: boolean;
    message: string;
    requiresApproval: boolean;
  };
}

export default function RegisterPage(): ReactElement {
  const router = useRouter();
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | undefined>();
  const [successAwaitingApproval, setSuccessAwaitingApproval] = useState(false);
  const [successImmediate, setSuccessImmediate] = useState(false);

  const handleSubmit = async (data: {
    username: string;
    email: string;
    password: string;
    firstName: string;
    lastName: string;
  }): Promise<void> => {
    setLoading(true);
    setError(undefined);

    try {
      const result = await graphqlRequest<RegisterData>(REGISTER_MUTATION, {
        input: data,
      });

      if (result.errors?.length) {
        setError(result.errors[0]?.message || 'Registration failed.');
        return;
      }

      if (result.data?.register.requiresApproval) {
        setSuccessAwaitingApproval(true);
      } else {
        setSuccessImmediate(true);
      }
    } catch {
      setError('An unexpected error occurred. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <main className="flex min-h-screen items-center justify-center bg-gray-50 px-4">
      <RegisterForm
        onSubmit={(data) => void handleSubmit(data)}
        loading={loading}
        error={error}
        successAwaitingApproval={successAwaitingApproval}
        successImmediate={successImmediate}
        onLoginClick={() => router.push('/login')}
      />
    </main>
  );
}
