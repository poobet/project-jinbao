import { CreateRoleUseCase } from '../create-role.use-case';
import type { IRoleRepository } from '../../../domain/repositories/role-repository.interface';
import type { Role } from '../../../domain/entities/role.entity';

describe('CreateRoleUseCase', () => {
  let useCase: CreateRoleUseCase;
  let roleRepo: jest.Mocked<IRoleRepository>;

  beforeEach(() => {
    roleRepo = {
      findById: jest.fn(),
      findByName: jest.fn().mockResolvedValue(null),
      create: jest.fn().mockImplementation((input: { name: string; description?: string }) =>
        Promise.resolve({
          id: 'new-role-id',
          name: input.name,
          description: input.description,
          isSystem: false,
          createdAt: new Date(),
          updatedAt: new Date(),
        } as Role),
      ),
      delete: jest.fn(),
      countUsersByRoleId: jest.fn(),
    };

    useCase = new CreateRoleUseCase(roleRepo);
  });

  it('should create a custom role successfully', async () => {
    const result = await useCase.execute({ name: 'MANAGER', description: 'Manager role' });

    expect(result.id).toBe('new-role-id');
    expect(result.name).toBe('MANAGER');
    expect(result.isSystem).toBe(false);
    expect(roleRepo.create).toHaveBeenCalledWith({
      name: 'MANAGER',
      description: 'Manager role',
    });
  });

  it('should throw ROLE_ALREADY_EXISTS on duplicate name', async () => {
    roleRepo.findByName.mockResolvedValue({
      id: 'existing',
      name: 'MANAGER',
      description: null,
      isSystem: false,
      createdAt: new Date(),
      updatedAt: new Date(),
    });

    await expect(
      useCase.execute({ name: 'MANAGER', description: 'Duplicate' }),
    ).rejects.toMatchObject({ code: 'ROLE_ALREADY_EXISTS' });
  });
});
