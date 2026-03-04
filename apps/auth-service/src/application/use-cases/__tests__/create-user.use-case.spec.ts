import { CreateUserUseCase, type CreateUserInput } from '../create-user.use-case';
import type { IUserRepository } from '../../../domain/repositories/user-repository.interface';
import type { IRoleRepository } from '../../../domain/repositories/role-repository.interface';
import { AccountStatus } from '../../../domain/entities/user.entity';
import type { User } from '../../../domain/entities/user.entity';
import type { Role } from '../../../domain/entities/role.entity';

jest.mock('bcrypt', () => ({
  hash: jest.fn().mockResolvedValue('$2b$12$hashedpassword'),
}));

describe('CreateUserUseCase', () => {
  let useCase: CreateUserUseCase;
  let userRepo: jest.Mocked<IUserRepository>;
  let roleRepo: jest.Mocked<IRoleRepository>;

  const mockRole: Role = {
    id: 'role-user',
    name: 'USER',
    description: 'Default',
    isSystem: true,
    createdAt: new Date(),
    updatedAt: new Date(),
  };

  beforeEach(() => {
    userRepo = {
      findById: jest.fn(),
      findByEmail: jest.fn().mockResolvedValue(null),
      findByUsername: jest.fn().mockResolvedValue(null),
      create: jest.fn().mockImplementation((input) =>
        Promise.resolve({
          id: 'new-user-id',
          ...input,
          passwordChangedAt: new Date(),
          createdAt: new Date(),
          updatedAt: new Date(),
        } as User),
      ),
      updateStatus: jest.fn(),
      updateRole: jest.fn(),
      updatePassword: jest.fn(),
      delete: jest.fn(),
    };

    roleRepo = {
      findById: jest.fn().mockResolvedValue(mockRole),
      findByName: jest.fn(),
      create: jest.fn(),
      delete: jest.fn(),
      countUsersByRoleId: jest.fn(),
    };

    useCase = new CreateUserUseCase(userRepo, roleRepo);
  });

  it('should create user with ACTIVE status', async () => {
    const input: CreateUserInput = {
      username: 'newuser',
      email: 'new@example.com',
      password: 'Password1',
      firstName: 'New',
      lastName: 'User',
      roleId: 'role-user',
    };

    const result = await useCase.execute(input);

    expect(result.id).toBe('new-user-id');
    expect(userRepo.create).toHaveBeenCalledWith(
      expect.objectContaining({ status: AccountStatus.ACTIVE }),
    );
  });

  it('should throw USER_ALREADY_EXISTS on duplicate email', async () => {
    userRepo.findByEmail.mockResolvedValue({
      id: 'existing',
      username: 'existing',
      email: 'new@example.com',
      passwordHash: 'hash',
      firstName: 'E',
      lastName: 'U',
      status: AccountStatus.ACTIVE,
      roleId: 'role-user',
      passwordChangedAt: new Date(),
      createdAt: new Date(),
      updatedAt: new Date(),
    });

    await expect(
      useCase.execute({
        username: 'newuser',
        email: 'new@example.com',
        password: 'Password1',
        firstName: 'New',
        lastName: 'User',
        roleId: 'role-user',
      }),
    ).rejects.toMatchObject({ code: 'USER_ALREADY_EXISTS' });
  });

  it('should throw WEAK_PASSWORD on weak password', async () => {
    await expect(
      useCase.execute({
        username: 'newuser',
        email: 'new@example.com',
        password: 'weak',
        firstName: 'New',
        lastName: 'User',
        roleId: 'role-user',
      }),
    ).rejects.toMatchObject({ code: 'WEAK_PASSWORD' });
  });

  it('should throw NOT_FOUND on non-existent role', async () => {
    roleRepo.findById.mockResolvedValue(null);

    await expect(
      useCase.execute({
        username: 'newuser',
        email: 'new@example.com',
        password: 'Password1',
        firstName: 'New',
        lastName: 'User',
        roleId: 'nonexistent-role',
      }),
    ).rejects.toMatchObject({ code: 'NOT_FOUND' });
  });
});
