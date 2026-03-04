import { ApproveUserUseCase } from '../approve-user.use-case';
import type { IUserRepository } from '../../../domain/repositories/user-repository.interface';
import { AccountStatus } from '../../../domain/entities/user.entity';
import type { User } from '../../../domain/entities/user.entity';

describe('ApproveUserUseCase', () => {
  let useCase: ApproveUserUseCase;
  let userRepo: jest.Mocked<IUserRepository>;

  const pendingUser: User = {
    id: 'user-1',
    username: 'john',
    email: 'john@example.com',
    passwordHash: 'hash',
    firstName: 'John',
    lastName: 'Doe',
    status: AccountStatus.PENDING_APPROVAL,
    roleId: 'role-user',
    passwordChangedAt: new Date(),
    createdAt: new Date(),
    updatedAt: new Date(),
  };

  beforeEach(() => {
    userRepo = {
      findById: jest.fn().mockResolvedValue(pendingUser),
      findByEmail: jest.fn(),
      findByUsername: jest.fn(),
      create: jest.fn(),
      updateStatus: jest.fn().mockResolvedValue({ ...pendingUser, status: AccountStatus.ACTIVE }),
      updateRole: jest.fn().mockResolvedValue({ ...pendingUser, roleId: 'role-admin' }),
      updatePassword: jest.fn(),
      delete: jest.fn(),
    };

    useCase = new ApproveUserUseCase(userRepo);
  });

  it('should approve a PENDING_APPROVAL user', async () => {
    const result = await useCase.execute({ userId: 'user-1' });

    expect(result.status).toBe(AccountStatus.ACTIVE);
    expect(userRepo.updateStatus).toHaveBeenCalledWith('user-1', AccountStatus.ACTIVE);
  });

  it('should approve with optional role override', async () => {
    userRepo.updateStatus.mockResolvedValue({
      ...pendingUser,
      status: AccountStatus.ACTIVE,
      roleId: 'role-admin',
    });

    await useCase.execute({ userId: 'user-1', roleId: 'role-admin' });

    expect(userRepo.updateRole).toHaveBeenCalledWith('user-1', 'role-admin');
    expect(userRepo.updateStatus).toHaveBeenCalledWith('user-1', AccountStatus.ACTIVE);
  });

  it('should throw NOT_FOUND when user does not exist', async () => {
    userRepo.findById.mockResolvedValue(null);

    await expect(useCase.execute({ userId: 'nonexistent' })).rejects.toMatchObject({
      code: 'NOT_FOUND',
    });
  });

  it('should throw INVALID_STATUS when user is not PENDING_APPROVAL', async () => {
    userRepo.findById.mockResolvedValue({ ...pendingUser, status: AccountStatus.ACTIVE });

    await expect(useCase.execute({ userId: 'user-1' })).rejects.toMatchObject({
      code: 'INVALID_STATUS',
    });
  });
});
