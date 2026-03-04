import { RefreshTokenUseCase, type RefreshTokenInput } from '../refresh-token.use-case';
import type { IRefreshTokenRepository } from '../../../domain/repositories/refresh-token-repository.interface';
import type { IUserRepository } from '../../../domain/repositories/user-repository.interface';
import type { RefreshToken } from '../../../domain/entities/refresh-token.entity';
import type { User } from '../../../domain/entities/user.entity';
import { AccountStatus } from '../../../domain/entities/user.entity';
import type { JwtService } from '@nestjs/jwt';

// Mock crypto
jest.mock('crypto', () => ({
  randomBytes: jest.fn(() => Buffer.from('b'.repeat(32))),
  createHash: jest.fn(() => ({
    update: jest.fn().mockReturnThis(),
    digest: jest.fn(() => 'mocked_new_hash'),
  })),
}));

describe('RefreshTokenUseCase', () => {
  let useCase: RefreshTokenUseCase;
  let refreshTokenRepo: jest.Mocked<IRefreshTokenRepository>;
  let userRepo: jest.Mocked<IUserRepository>;
  let jwtService: jest.Mocked<JwtService>;

  const mockActiveUser: User = {
    id: 'user-1',
    username: 'john',
    email: 'john@example.com',
    passwordHash: '$2b$12$hashedpassword',
    firstName: 'John',
    lastName: 'Doe',
    status: AccountStatus.ACTIVE,
    roleId: 'role-1',
    passwordChangedAt: new Date(),
    createdAt: new Date(),
    updatedAt: new Date(),
  };

  const mockValidToken: RefreshToken = {
    id: 'rt-1',
    tokenHash: 'mocked_new_hash',
    userId: 'user-1',
    familyId: 'family-1',
    isRevoked: false,
    expiresAt: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000),
    createdAt: new Date(),
  };

  beforeEach(() => {
    refreshTokenRepo = {
      findByTokenHash: jest.fn(),
      create: jest.fn(),
      revokeById: jest.fn(),
      revokeByFamily: jest.fn(),
      revokeAllByUserId: jest.fn(),
      deleteExpired: jest.fn(),
    };

    userRepo = {
      findById: jest.fn(),
      findByEmail: jest.fn(),
      findByUsername: jest.fn(),
      create: jest.fn(),
      updateStatus: jest.fn(),
      updateRole: jest.fn(),
      updatePassword: jest.fn(),
      delete: jest.fn(),
    };

    jwtService = {
      sign: jest.fn().mockReturnValue('new_access_token'),
    } as unknown as jest.Mocked<JwtService>;

    useCase = new RefreshTokenUseCase(refreshTokenRepo, userRepo, jwtService);
  });

  afterEach(() => {
    jest.clearAllMocks();
  });

  it('should refresh tokens successfully with valid token', async () => {
    refreshTokenRepo.findByTokenHash.mockResolvedValue(mockValidToken);
    userRepo.findById.mockResolvedValue(mockActiveUser);
    refreshTokenRepo.create.mockResolvedValue({
      ...mockValidToken,
      id: 'rt-2',
      tokenHash: 'new_hash',
    });

    const input: RefreshTokenInput = { token: 'valid_raw_token' };
    const result = await useCase.execute(input);

    expect(result.accessToken).toBe('new_access_token');
    expect(result.refreshToken).toBeDefined();
    expect(refreshTokenRepo.revokeById).toHaveBeenCalledWith('rt-1');
  });

  it('should throw INVALID_REFRESH_TOKEN when token not found', async () => {
    refreshTokenRepo.findByTokenHash.mockResolvedValue(null);

    const input: RefreshTokenInput = { token: 'nonexistent_token' };

    await expect(useCase.execute(input)).rejects.toMatchObject({
      code: 'INVALID_REFRESH_TOKEN',
    });
  });

  it('should throw REFRESH_TOKEN_EXPIRED when token is expired', async () => {
    const expiredToken: RefreshToken = {
      ...mockValidToken,
      expiresAt: new Date(Date.now() - 1000),
    };
    refreshTokenRepo.findByTokenHash.mockResolvedValue(expiredToken);

    const input: RefreshTokenInput = { token: 'expired_token' };

    await expect(useCase.execute(input)).rejects.toMatchObject({
      code: 'REFRESH_TOKEN_EXPIRED',
    });
  });

  it('should revoke entire family on replay detection (revoked token presented)', async () => {
    const revokedToken: RefreshToken = {
      ...mockValidToken,
      isRevoked: true,
    };
    refreshTokenRepo.findByTokenHash.mockResolvedValue(revokedToken);

    const input: RefreshTokenInput = { token: 'replayed_token' };

    await expect(useCase.execute(input)).rejects.toMatchObject({
      code: 'REFRESH_TOKEN_REVOKED',
    });
    expect(refreshTokenRepo.revokeByFamily).toHaveBeenCalledWith('family-1');
  });

  it('should throw ACCOUNT_DISABLED when user is deactivated', async () => {
    const deactivatedUser: User = { ...mockActiveUser, status: AccountStatus.DEACTIVATED };
    refreshTokenRepo.findByTokenHash.mockResolvedValue(mockValidToken);
    userRepo.findById.mockResolvedValue(deactivatedUser);

    const input: RefreshTokenInput = { token: 'valid_token' };

    await expect(useCase.execute(input)).rejects.toMatchObject({
      code: 'ACCOUNT_DISABLED',
    });
  });
});
