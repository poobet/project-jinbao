/**
 * Shared authentication types for IAM.
 * Used by api-gateway, auth-service, and web app.
 */

// --- Input DTOs ---

export interface LoginInput {
  readonly email: string;
  readonly password: string;
}

export interface RegisterInput {
  readonly username: string;
  readonly email: string;
  readonly password: string;
  readonly firstName: string;
  readonly lastName: string;
}

// --- Response DTOs ---

export interface LoginResponse {
  readonly accessToken: string;
  readonly refreshToken: string;
  readonly passwordExpired: boolean;
}

export interface RegisterResponse {
  readonly success: boolean;
  readonly message: string;
  readonly requiresApproval: boolean;
}

export interface RefreshTokenResponse {
  readonly accessToken: string;
  readonly refreshToken: string;
}

export interface ChangePasswordResponse {
  readonly success: boolean;
}

// --- JWT Payload ---

export interface JwtPayload {
  /** userId */
  readonly sub: string;
  readonly email: string;
  /** Role name (e.g., 'ADMIN', 'USER') */
  readonly role: string;
  /** true if password is older than 90 days */
  readonly passwordExpired: boolean;
  /** issued at (epoch seconds) */
  readonly iat?: number;
  /** expiration (epoch seconds) */
  readonly exp?: number;
}
