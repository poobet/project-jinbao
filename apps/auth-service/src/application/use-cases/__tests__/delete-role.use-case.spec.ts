import { DeleteRoleUseCase } from '../delete-role.use-case';
import type { IRoleRepository } from '../../../domain/repositories/role-repository.interface';
import type { Role } from '../../../domain/entities/role.entity';

describe('DeleteRoleUseCase', () => {
  let useCase: DeleteRoleUseCase;
  let roleRepo: jest.Mocked<IRoleRepository>;

  const customRole: Role = {
    id: 'role-custom',
    name: 'MANAGER',
    description: 'Custom manager role',
    isSystem: false,
    createdAt: new Date(),
    updatedAt: new Date(),
  };

  const systemRole: Role = {
    id: 'role-admin',
    name: 'ADMIN',
    description: 'System admin role',
    isSystem: true,
    createdAt: new Date(),
    updatedAt: new Date(),
  };

  beforeEach(() => {
    roleRepo = {
      findById: jest.fn().mockResolvedValue(customRole),
      findByName: jest.fn(),
      create: jest.fn(),
      delete: jest.fn().mockResolvedValue(undefined),
      countUsersByRoleId: jest.fn().mockResolvedValue(0),
    };

    useCase = new DeleteRoleUseCase(roleRepo);
  });

  it('should delete a custom role with no users', async () => {
    await useCase.execute('role-custom');

    expect(roleRepo.delete).toHaveBeenCalledWith('role-custom');
  });

  it('should throw SYSTEM_ROLE_PROTECTED for system roles', async () => {
    roleRepo.findById.mockResolvedValue(systemRole);

    await expect(useCase.execute('role-admin')).rejects.toMatchObject({
      code: 'SYSTEM_ROLE_PROTECTED',
    });
  });

  it('should throw ROLE_IN_USE when users are assigned', async () => {
    roleRepo.countUsersByRoleId.mockResolvedValue(3);

    await expect(useCase.execute('role-custom')).rejects.toMatchObject({
      code: 'ROLE_IN_USE',
    });
  });
});
