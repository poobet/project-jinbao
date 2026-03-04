import { DeactivateUserUseCase } from '../deactivate-user.use-case';
import type { IUserRepository } from '../../../domain/repositories/user-repository.interface';
import type { IRefreshTokenRepository } from '../../../domain/repositories/refresh-token-repository.interface';
import { AccountStatus } from '../../../domain/entities/user.entity';
import type { User } from '../../../domain/entities/user.entity';

describe('DeactivateUserUseCase', () => {
  let useCase: DeactivateUserUseCase;
  let userRepo: jest.Mocked<IUserRepository>;
  let refreshTokenRepo: jest.Mocked<IRefreshTokenRepository>;

  const activeUser: User = {
    id: 'user-1',
    username: 'john',
    email: 'john@example.com',
    passwordHash: 'hash',
    firstName: 'John',
    lastName: 'Doe',
    status: AccountStatus.ACTIVE,
    roleId: 'role-user',
    passwordChangedAt: new Date(),
    createdAt: new Date(),
    updatedAt: new Date(),
  };

  beforeEach(() => {
    userRepo = {
      findById: jest.fn().mockResolvedValue(activeUser),
      findByEmail: jest.fn(),
      findByUsername: jest.fn(),
      create: jest.fn(),
      updateStatus: jest
        .fn()
        .mockResolvedValue({ ...activeUser, status: AccountStatus.DEACTIVATED }),
      updateRole: jest.fn(),
      updatePassword: jest.fn(),
      delete: jest.fn(),
    };

    refreshTokenRepo = {
      findByTokenHash: jest.fn(),
      create: jest.fn(),
      revokeById: jest.fn(),
      revokeByFamily: jest.fn(),
      revokeAllByUserId: jest.fn().mockResolvedValue(undefined),
      deleteExpired: jest.fn(),
    };

    useCase = new DeactivateUserUseCase(userRepo, refreshTokenRepo);
  });

  it('should deactivate an ACTIVE user', async () => {
    const result = await useCase.execute('user-1');

    expect(result.status).toBe(AccountStatus.DEACTIVATED);
    expect(userRepo.updateStatus).toHaveBeenCalledWith('user-1', AccountStatus.DEACTIVATED);
  });

  it('should revoke all refresh tokens on deactivation', async () => {
    await useCase.execute('user-1');

    expect(refreshTokenRepo.revokeAllByUserId).toHaveBeenCalledWith('user-1');
  });

  it('should throw NOT_FOUND when user does not exist', async () => {
    userRepo.findById.mockResolvedValue(null);

    await expect(useCase.execute('nonexistent')).rejects.toMatchObject({
      code: 'NOT_FOUND',
    });
  });
});
