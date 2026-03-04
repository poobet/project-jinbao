import type { RefreshToken } from '../entities/refresh-token.entity';

/**
 * RefreshTokenRepository interface — defines the persistence contract for RefreshToken domain.
 * CRITICAL: Zero Prisma/database imports here. Infrastructure layer implements this.
 */
export interface IRefreshTokenRepository {
  findByTokenHash(tokenHash: string): Promise<RefreshToken | null>;
  create(input: CreateRefreshTokenInput): Promise<RefreshToken>;
  revokeById(id: string): Promise<void>;
  revokeByFamily(familyId: string): Promise<void>;
  revokeAllByUserId(userId: string): Promise<void>;
  deleteExpired(): Promise<number>;
}

export interface CreateRefreshTokenInput {
  readonly tokenHash: string;
  readonly userId: string;
  readonly familyId: string;
  readonly expiresAt: Date;
}

/**
 * DI injection token for the refresh token repository.
 */
export const REFRESH_TOKEN_REPOSITORY = Symbol('IRefreshTokenRepository');
