import { RegisterUserUseCase, type RegisterUserInput } from '../register-user.use-case';
import type { IUserRepository } from '../../../domain/repositories/user-repository.interface';
import type { IRoleRepository } from '../../../domain/repositories/role-repository.interface';
import type { ISystemConfigRepository } from '../../../domain/repositories/system-config-repository.interface';
import { AccountStatus } from '../../../domain/entities/user.entity';
import type { User } from '../../../domain/entities/user.entity';
import type { Role } from '../../../domain/entities/role.entity';
import type { SystemConfig } from '../../../domain/entities/system-config.entity';

jest.mock('bcrypt', () => ({
  hash: jest.fn().mockResolvedValue('$2b$12$hashedpassword'),
}));

describe('RegisterUserUseCase', () => {
  let useCase: RegisterUserUseCase;
  let userRepo: jest.Mocked<IUserRepository>;
  let roleRepo: jest.Mocked<IRoleRepository>;
  let configRepo: jest.Mocked<ISystemConfigRepository>;

  const mockUserRole: Role = {
    id: 'role-user',
    name: 'USER',
    description: 'Default role',
    isSystem: true,
    createdAt: new Date(),
    updatedAt: new Date(),
  };

  const approvalRequiredConfig: SystemConfig = {
    id: 'config-1',
    key: 'registrationApprovalRequired',
    value: 'true',
    createdAt: new Date(),
    updatedAt: new Date(),
  };

  const approvalBypassConfig: SystemConfig = {
    ...approvalRequiredConfig,
    value: 'false',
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
      findById: jest.fn(),
      findByName: jest.fn().mockResolvedValue(mockUserRole),
      create: jest.fn(),
      delete: jest.fn(),
      countUsersByRoleId: jest.fn(),
    };

    configRepo = {
      findByKey: jest.fn().mockResolvedValue(approvalRequiredConfig),
      upsert: jest.fn(),
    };

    useCase = new RegisterUserUseCase(userRepo, roleRepo, configRepo);
  });

  it('should register with PENDING_APPROVAL when approval required', async () => {
    const input: RegisterUserInput = {
      username: 'john',
      email: 'john@example.com',
      password: 'Password1',
      firstName: 'John',
      lastName: 'Doe',
    };

    const result = await useCase.execute(input);

    expect(result.success).toBe(true);
    expect(result.requiresApproval).toBe(true);
    expect(userRepo.create).toHaveBeenCalledWith(
      expect.objectContaining({ status: AccountStatus.PENDING_APPROVAL }),
    );
  });

  it('should register with ACTIVE when approval bypassed', async () => {
    configRepo.findByKey.mockResolvedValue(approvalBypassConfig);

    const input: RegisterUserInput = {
      username: 'john',
      email: 'john@example.com',
      password: 'Password1',
      firstName: 'John',
      lastName: 'Doe',
    };

    const result = await useCase.execute(input);

    expect(result.success).toBe(true);
    expect(result.requiresApproval).toBe(false);
    expect(userRepo.create).toHaveBeenCalledWith(
      expect.objectContaining({ status: AccountStatus.ACTIVE }),
    );
  });

  it('should throw USER_ALREADY_EXISTS on duplicate email', async () => {
    userRepo.findByEmail.mockResolvedValue({
      id: 'existing',
      username: 'existing',
      email: 'john@example.com',
      passwordHash: 'hash',
      firstName: 'John',
      lastName: 'Doe',
      status: AccountStatus.ACTIVE,
      roleId: 'role-user',
      passwordChangedAt: new Date(),
      createdAt: new Date(),
      updatedAt: new Date(),
    });

    const input: RegisterUserInput = {
      username: 'john2',
      email: 'john@example.com',
      password: 'Password1',
      firstName: 'John',
      lastName: 'Doe',
    };

    await expect(useCase.execute(input)).rejects.toMatchObject({
      code: 'USER_ALREADY_EXISTS',
    });
  });

  it('should throw USER_ALREADY_EXISTS on duplicate username', async () => {
    userRepo.findByUsername.mockResolvedValue({
      id: 'existing',
      username: 'john',
      email: 'other@example.com',
      passwordHash: 'hash',
      firstName: 'John',
      lastName: 'Doe',
      status: AccountStatus.ACTIVE,
      roleId: 'role-user',
      passwordChangedAt: new Date(),
      createdAt: new Date(),
      updatedAt: new Date(),
    });

    const input: RegisterUserInput = {
      username: 'john',
      email: 'john@example.com',
      password: 'Password1',
      firstName: 'John',
      lastName: 'Doe',
    };

    await expect(useCase.execute(input)).rejects.toMatchObject({
      code: 'USER_ALREADY_EXISTS',
    });
  });

  it('should throw WEAK_PASSWORD on weak password', async () => {
    const input: RegisterUserInput = {
      username: 'john',
      email: 'john@example.com',
      password: 'weak',
      firstName: 'John',
      lastName: 'Doe',
    };

    await expect(useCase.execute(input)).rejects.toMatchObject({
      code: 'WEAK_PASSWORD',
    });
  });
});
