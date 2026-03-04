import { LoginUseCase, type LoginInput } from '../login.use-case';
import type { IUserRepository } from '../../../domain/repositories/user-repository.interface';
import type { IRefreshTokenRepository } from '../../../domain/repositories/refresh-token-repository.interface';
import type { User } from '../../../domain/entities/user.entity';
import { AccountStatus } from '../../../domain/entities/user.entity';
import type { JwtService } from '@nestjs/jwt';

// Mock bcrypt
jest.mock('bcrypt', () => ({
  compare: jest.fn(),
}));

// Mock crypto
jest.mock('crypto', () => ({
  randomBytes: jest.fn(() => Buffer.from('a'.repeat(32))),
  createHash: jest.fn(() => ({
    update: jest.fn().mockReturnThis(),
    digest: jest.fn(() => 'mocked_hash'),
  })),
  randomUUID: jest.fn(() => 'mocked-uuid'),
}));

import * as bcrypt from 'bcrypt';

describe('LoginUseCase', () => {
  let useCase: LoginUseCase;
  let userRepo: jest.Mocked<IUserRepository>;
  let refreshTokenRepo: jest.Mocked<IRefreshTokenRepository>;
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

  beforeEach(() => {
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

    refreshTokenRepo = {
      findByTokenHash: jest.fn(),
      create: jest.fn(),
      revokeById: jest.fn(),
      revokeByFamily: jest.fn(),
      revokeAllByUserId: jest.fn(),
      deleteExpired: jest.fn(),
    };

    jwtService = {
      sign: jest.fn().mockReturnValue('mocked_jwt_token'),
    } as unknown as jest.Mocked<JwtService>;

    useCase = new LoginUseCase(userRepo, refreshTokenRepo, jwtService);
  });

  afterEach(() => {
    jest.clearAllMocks();
  });

  it('should login successfully with valid credentials', async () => {
    userRepo.findByEmail.mockResolvedValue(mockActiveUser);
    (bcrypt.compare as jest.Mock).mockResolvedValue(true);
    refreshTokenRepo.create.mockResolvedValue({
      id: 'rt-1',
      tokenHash: 'hash',
      userId: 'user-1',
      familyId: 'fam-1',
      isRevoked: false,
      expiresAt: new Date(),
      createdAt: new Date(),
    });

    const input: LoginInput = { email: 'john@example.com', password: 'Password1' };
    const result = await useCase.execute(input);

    expect(result.accessToken).toBe('mocked_jwt_token');
    expect(result.refreshToken).toBeDefined();
    expect(result.passwordExpired).toBe(false);
    expect(userRepo.findByEmail).toHaveBeenCalledWith('john@example.com');
    expect(bcrypt.compare).toHaveBeenCalledWith('Password1', mockActiveUser.passwordHash);
  });

  it('should throw INVALID_CREDENTIALS when email not found', async () => {
    userRepo.findByEmail.mockResolvedValue(null);

    const input: LoginInput = { email: 'unknown@example.com', password: 'Password1' };

    await expect(useCase.execute(input)).rejects.toMatchObject({
      code: 'INVALID_CREDENTIALS',
    });
  });

  it('should throw INVALID_CREDENTIALS when password is wrong', async () => {
    userRepo.findByEmail.mockResolvedValue(mockActiveUser);
    (bcrypt.compare as jest.Mock).mockResolvedValue(false);

    const input: LoginInput = { email: 'john@example.com', password: 'WrongPass1' };

    await expect(useCase.execute(input)).rejects.toMatchObject({
      code: 'INVALID_CREDENTIALS',
    });
  });

  it('should throw ACCOUNT_PENDING_APPROVAL when user status is PENDING_APPROVAL', async () => {
    const pendingUser: User = { ...mockActiveUser, status: AccountStatus.PENDING_APPROVAL };
    userRepo.findByEmail.mockResolvedValue(pendingUser);

    const input: LoginInput = { email: 'john@example.com', password: 'Password1' };

    await expect(useCase.execute(input)).rejects.toMatchObject({
      code: 'ACCOUNT_PENDING_APPROVAL',
    });
  });

  it('should throw ACCOUNT_DISABLED when user status is DEACTIVATED', async () => {
    const deactivatedUser: User = { ...mockActiveUser, status: AccountStatus.DEACTIVATED };
    userRepo.findByEmail.mockResolvedValue(deactivatedUser);

    const input: LoginInput = { email: 'john@example.com', password: 'Password1' };

    await expect(useCase.execute(input)).rejects.toMatchObject({
      code: 'ACCOUNT_DISABLED',
    });
  });

  it('should set passwordExpired to true when password is older than 90 days', async () => {
    const ninetyOneDaysAgo = new Date(Date.now() - 91 * 24 * 60 * 60 * 1000);
    const expiredUser: User = { ...mockActiveUser, passwordChangedAt: ninetyOneDaysAgo };
    userRepo.findByEmail.mockResolvedValue(expiredUser);
    (bcrypt.compare as jest.Mock).mockResolvedValue(true);
    refreshTokenRepo.create.mockResolvedValue({
      id: 'rt-1',
      tokenHash: 'hash',
      userId: 'user-1',
      familyId: 'fam-1',
      isRevoked: false,
      expiresAt: new Date(),
      createdAt: new Date(),
    });

    const input: LoginInput = { email: 'john@example.com', password: 'Password1' };
    const result = await useCase.execute(input);

    expect(result.passwordExpired).toBe(true);
    expect(jwtService.sign).toHaveBeenCalledWith(
      expect.objectContaining({ passwordExpired: true }),
    );
  });

  it('should include correct claims in JWT payload', async () => {
    userRepo.findByEmail.mockResolvedValue(mockActiveUser);
    (bcrypt.compare as jest.Mock).mockResolvedValue(true);
    refreshTokenRepo.create.mockResolvedValue({
      id: 'rt-1',
      tokenHash: 'hash',
      userId: 'user-1',
      familyId: 'fam-1',
      isRevoked: false,
      expiresAt: new Date(),
      createdAt: new Date(),
    });

    // Mock role name lookup — we need to add the role name somehow.
    // For the use case, the role name is looked up from the roleId.

    const input: LoginInput = { email: 'john@example.com', password: 'Password1' };
    await useCase.execute(input);

    expect(jwtService.sign).toHaveBeenCalledWith(
      expect.objectContaining({
        sub: 'user-1',
        email: 'john@example.com',
        passwordExpired: false,
      }),
    );
  });
});
