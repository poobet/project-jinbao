import type { StandardizedError } from '@project-jinbao/types';
import { ErrorCode } from '@project-jinbao/types';

/**
 * Password complexity validation.
 * Requirements: min 8 chars, at least 1 uppercase, 1 lowercase, 1 digit.
 * CRITICAL: Zero framework imports — pure utility function.
 */
export function validatePassword(password: string): void {
  const errors: string[] = [];

  if (password.length < 8) {
    errors.push('at least 8 characters');
  }
  if (!/[A-Z]/.test(password)) {
    errors.push('at least 1 uppercase letter');
  }
  if (!/[a-z]/.test(password)) {
    errors.push('at least 1 lowercase letter');
  }
  if (!/[0-9]/.test(password)) {
    errors.push('at least 1 digit');
  }

  if (errors.length > 0) {
    const error: StandardizedError = {
      code: ErrorCode.WEAK_PASSWORD,
      message: `Password must contain ${errors.join(', ')}.`,
    };
    throw error;
  }
}

/**
 * Check if a password has expired (older than 90 days).
 */
export function isPasswordExpired(passwordChangedAt: Date): boolean {
  const ninetyDaysMs = 90 * 24 * 60 * 60 * 1000;
  return Date.now() - passwordChangedAt.getTime() > ninetyDaysMs;
}
