import { AssignRoleUseCase } from '../assign-role.use-case';
import type { IUserRepository } from '../../../domain/repositories/user-repository.interface';
import type { IRoleRepository } from '../../../domain/repositories/role-repository.interface';
import { AccountStatus } from '../../../domain/entities/user.entity';
import type { User } from '../../../domain/entities/user.entity';

describe('AssignRoleUseCase', () => {
  let useCase: AssignRoleUseCase;
  let userRepo: jest.Mocked<IUserRepository>;
  let roleRepo: jest.Mocked<IRoleRepository>;

  const mockUser: User = {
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
      findById: jest.fn().mockResolvedValue(mockUser),
      findByEmail: jest.fn(),
      findByUsername: jest.fn(),
      create: jest.fn(),
      updateStatus: jest.fn(),
      updateRole: jest.fn().mockResolvedValue({ ...mockUser, roleId: 'role-admin' }),
      updatePassword: jest.fn(),
      delete: jest.fn(),
    };

    roleRepo = {
      findById: jest.fn().mockResolvedValue({
        id: 'role-admin',
        name: 'ADMIN',
        description: null,
        isSystem: true,
        createdAt: new Date(),
        updatedAt: new Date(),
      }),
      findByName: jest.fn(),
      create: jest.fn(),
      delete: jest.fn(),
      countUsersByRoleId: jest.fn(),
    };

    useCase = new AssignRoleUseCase(userRepo, roleRepo);
  });

  it('should assign role to user', async () => {
    const result = await useCase.execute({ userId: 'user-1', roleId: 'role-admin' });

    expect(result.roleId).toBe('role-admin');
    expect(userRepo.updateRole).toHaveBeenCalledWith('user-1', 'role-admin');
  });

  it('should throw NOT_FOUND when user does not exist', async () => {
    userRepo.findById.mockResolvedValue(null);

    await expect(
      useCase.execute({ userId: 'nonexistent', roleId: 'role-admin' }),
    ).rejects.toMatchObject({ code: 'NOT_FOUND' });
  });

  it('should throw NOT_FOUND when role does not exist', async () => {
    roleRepo.findById.mockResolvedValue(null);

    await expect(
      useCase.execute({ userId: 'user-1', roleId: 'nonexistent' }),
    ).rejects.toMatchObject({ code: 'NOT_FOUND' });
  });
});
