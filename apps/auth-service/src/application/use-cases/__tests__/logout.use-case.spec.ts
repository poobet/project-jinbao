import { LogoutUseCase, type LogoutInput } from '../logout.use-case';
import type { IRefreshTokenRepository } from '../../../domain/repositories/refresh-token-repository.interface';
import type { RefreshToken } from '../../../domain/entities/refresh-token.entity';

jest.mock('crypto', () => ({
  createHash: jest.fn(() => ({
    update: jest.fn().mockReturnThis(),
    digest: jest.fn(() => 'mocked_token_hash'),
  })),
}));

describe('LogoutUseCase', () => {
  let useCase: LogoutUseCase;
  let refreshTokenRepo: jest.Mocked<IRefreshTokenRepository>;

  const mockToken: RefreshToken = {
    id: 'rt-1',
    tokenHash: 'mocked_token_hash',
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

    useCase = new LogoutUseCase(refreshTokenRepo);
  });

  afterEach(() => {
    jest.clearAllMocks();
  });

  it('should revoke all user tokens when no specific token provided', async () => {
    const input: LogoutInput = { userId: 'user-1' };
    const result = await useCase.execute(input);

    expect(result.success).toBe(true);
    expect(refreshTokenRepo.revokeAllByUserId).toHaveBeenCalledWith('user-1');
    expect(refreshTokenRepo.findByTokenHash).not.toHaveBeenCalled();
  });

  it('should revoke token family when specific token is provided', async () => {
    refreshTokenRepo.findByTokenHash.mockResolvedValue(mockToken);

    const input: LogoutInput = { userId: 'user-1', token: 'raw_refresh_token' };
    const result = await useCase.execute(input);

    expect(result.success).toBe(true);
    expect(refreshTokenRepo.findByTokenHash).toHaveBeenCalledWith('mocked_token_hash');
    expect(refreshTokenRepo.revokeByFamily).toHaveBeenCalledWith('family-1');
    expect(refreshTokenRepo.revokeAllByUserId).not.toHaveBeenCalled();
  });

  it('should succeed even if specific token is not found in DB', async () => {
    refreshTokenRepo.findByTokenHash.mockResolvedValue(null);

    const input: LogoutInput = { userId: 'user-1', token: 'unknown_token' };
    const result = await useCase.execute(input);

    expect(result.success).toBe(true);
    expect(refreshTokenRepo.revokeByFamily).not.toHaveBeenCalled();
  });

  it('should throw when userId is empty', async () => {
    const input: LogoutInput = { userId: '' };

    await expect(useCase.execute(input)).rejects.toMatchObject({
      code: 'AUTH_INVALID_CREDENTIALS',
    });
  });
});
