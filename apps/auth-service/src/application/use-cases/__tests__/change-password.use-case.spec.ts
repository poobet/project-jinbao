import { ChangePasswordUseCase, type ChangePasswordInput } from '../change-password.use-case';
import type { IUserRepository } from '../../../domain/repositories/user-repository.interface';
import type { IRefreshTokenRepository } from '../../../domain/repositories/refresh-token-repository.interface';
import type { User } from '../../../domain/entities/user.entity';
import { AccountStatus } from '../../../domain/entities/user.entity';

// Mock bcrypt
jest.mock('bcrypt', () => ({
  compare: jest.fn(),
  hash: jest.fn(),
}));

import * as bcrypt from 'bcrypt';

describe('ChangePasswordUseCase', () => {
  let useCase: ChangePasswordUseCase;
  let userRepo: jest.Mocked<IUserRepository>;
  let refreshTokenRepo: jest.Mocked<IRefreshTokenRepository>;

  const mockUser: User = {
    id: 'user-1',
    username: 'john',
    email: 'john@example.com',
    passwordHash: '$2b$12$oldhash',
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

    useCase = new ChangePasswordUseCase(userRepo, refreshTokenRepo);
  });

  afterEach(() => {
    jest.clearAllMocks();
  });

  it('should change password successfully', async () => {
    userRepo.findById.mockResolvedValue(mockUser);
    (bcrypt.compare as jest.Mock).mockResolvedValue(true);
    (bcrypt.hash as jest.Mock).mockResolvedValue('$2b$12$newhash');
    userRepo.updatePassword.mockResolvedValue({
      ...mockUser,
      passwordHash: '$2b$12$newhash',
    });

    const input: ChangePasswordInput = {
      userId: 'user-1',
      currentPassword: 'OldPass1',
      newPassword: 'NewPass1',
    };

    const result = await useCase.execute(input);
    expect(result.success).toBe(true);
    expect(userRepo.updatePassword).toHaveBeenCalledWith(
      'user-1',
      '$2b$12$newhash',
      expect.any(Date),
    );
    expect(refreshTokenRepo.revokeAllByUserId).toHaveBeenCalledWith('user-1');
  });

  it('should throw INVALID_CREDENTIALS when current password is wrong', async () => {
    userRepo.findById.mockResolvedValue(mockUser);
    (bcrypt.compare as jest.Mock).mockResolvedValue(false);

    const input: ChangePasswordInput = {
      userId: 'user-1',
      currentPassword: 'WrongPass1',
      newPassword: 'NewPass1',
    };

    await expect(useCase.execute(input)).rejects.toMatchObject({
      code: 'INVALID_CREDENTIALS',
    });
  });

  it('should throw WEAK_PASSWORD when new password fails complexity', async () => {
    userRepo.findById.mockResolvedValue(mockUser);
    (bcrypt.compare as jest.Mock).mockResolvedValue(true);

    const input: ChangePasswordInput = {
      userId: 'user-1',
      currentPassword: 'OldPass1',
      newPassword: 'weak', // too short, no uppercase/digit
    };

    await expect(useCase.execute(input)).rejects.toMatchObject({
      code: 'WEAK_PASSWORD',
    });
  });

  it('should update passwordChangedAt on successful password change', async () => {
    userRepo.findById.mockResolvedValue(mockUser);
    (bcrypt.compare as jest.Mock).mockResolvedValue(true);
    (bcrypt.hash as jest.Mock).mockResolvedValue('$2b$12$newhash');
    userRepo.updatePassword.mockResolvedValue({
      ...mockUser,
      passwordHash: '$2b$12$newhash',
    });

    const beforeExec = new Date();

    const input: ChangePasswordInput = {
      userId: 'user-1',
      currentPassword: 'OldPass1',
      newPassword: 'NewPass1',
    };

    await useCase.execute(input);

    const updateCall = userRepo.updatePassword.mock.calls[0];
    const passwordChangedAt = updateCall?.[2] as Date;
    expect(passwordChangedAt.getTime()).toBeGreaterThanOrEqual(beforeExec.getTime());
  });

  it('should revoke all refresh tokens on password change', async () => {
    userRepo.findById.mockResolvedValue(mockUser);
    (bcrypt.compare as jest.Mock).mockResolvedValue(true);
    (bcrypt.hash as jest.Mock).mockResolvedValue('$2b$12$newhash');
    userRepo.updatePassword.mockResolvedValue({
      ...mockUser,
      passwordHash: '$2b$12$newhash',
    });

    const input: ChangePasswordInput = {
      userId: 'user-1',
      currentPassword: 'OldPass1',
      newPassword: 'NewPass1',
    };

    await useCase.execute(input);
    expect(refreshTokenRepo.revokeAllByUserId).toHaveBeenCalledWith('user-1');
  });
});
