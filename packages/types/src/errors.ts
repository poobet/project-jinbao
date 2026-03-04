/**
 * Standardized Error Object for RabbitMQ error propagation.
 * Microservices return this when an error occurs — gateway maps it to a GraphQL error.
 */
export interface StandardizedError {
  /** Machine-readable error code, e.g. "AUTH_INVALID_CREDENTIALS" */
  readonly code: string;
  /** Human-readable error message */
  readonly message: string;
  /** Optional additional details */
  readonly details?: Record<string, unknown>;
}

/**
 * Type guard — check if an unknown value is a StandardizedError
 */
export function isStandardizedError(value: unknown): value is StandardizedError {
  return (
    typeof value === 'object' &&
    value !== null &&
    'code' in value &&
    'message' in value &&
    typeof (value as Record<string, unknown>)['code'] === 'string' &&
    typeof (value as Record<string, unknown>)['message'] === 'string'
  );
}

/**
 * Well-known error codes shared across services.
 */
export const ErrorCode = {
  // Auth domain
  AUTH_INVALID_CREDENTIALS: 'AUTH_INVALID_CREDENTIALS',
  AUTH_USER_NOT_FOUND: 'AUTH_USER_NOT_FOUND',
  AUTH_TOKEN_INVALID: 'AUTH_TOKEN_INVALID',
  AUTH_TOKEN_EXPIRED: 'AUTH_TOKEN_EXPIRED',
  AUTH_FORBIDDEN: 'AUTH_FORBIDDEN',
  // IAM domain
  INVALID_CREDENTIALS: 'INVALID_CREDENTIALS',
  ACCOUNT_PENDING_APPROVAL: 'ACCOUNT_PENDING_APPROVAL',
  ACCOUNT_DISABLED: 'ACCOUNT_DISABLED',
  WEAK_PASSWORD: 'WEAK_PASSWORD',
  USER_ALREADY_EXISTS: 'USER_ALREADY_EXISTS',
  ROLE_ALREADY_EXISTS: 'ROLE_ALREADY_EXISTS',
  SYSTEM_ROLE_PROTECTED: 'SYSTEM_ROLE_PROTECTED',
  ROLE_IN_USE: 'ROLE_IN_USE',
  PASSWORD_CHANGE_REQUIRED: 'PASSWORD_CHANGE_REQUIRED',
  REFRESH_TOKEN_EXPIRED: 'REFRESH_TOKEN_EXPIRED',
  REFRESH_TOKEN_REVOKED: 'REFRESH_TOKEN_REVOKED',
  INVALID_REFRESH_TOKEN: 'INVALID_REFRESH_TOKEN',
  NOT_FOUND: 'NOT_FOUND',
  INVALID_STATUS: 'INVALID_STATUS',
  FORBIDDEN: 'FORBIDDEN',
  // Inventory domain
  INVENTORY_NOT_FOUND: 'INVENTORY_NOT_FOUND',
  INVENTORY_INSUFFICIENT_STOCK: 'INVENTORY_INSUFFICIENT_STOCK',
  // Generic
  INTERNAL_ERROR: 'INTERNAL_ERROR',
  VALIDATION_ERROR: 'VALIDATION_ERROR',
  BROKER_UNAVAILABLE: 'BROKER_UNAVAILABLE',
} as const;

export type ErrorCodeValue = (typeof ErrorCode)[keyof typeof ErrorCode];
