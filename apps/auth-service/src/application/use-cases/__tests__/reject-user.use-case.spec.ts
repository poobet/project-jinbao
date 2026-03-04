import { RejectUserUseCase } from '../reject-user.use-case';
import type { IUserRepository } from '../../../domain/repositories/user-repository.interface';
import type { IRejectedUserAuditRepository } from '../../../domain/repositories/rejected-user-audit-repository.interface';
import { AccountStatus } from '../../../domain/entities/user.entity';
import type { User } from '../../../domain/entities/user.entity';

jest.mock('crypto', () => ({
  createHash: jest.fn(() => ({
    update: jest.fn().mockReturnThis(),
    digest: jest.fn(() => 'mocked_user_id_hash'),
  })),
}));

describe('RejectUserUseCase', () => {
  let useCase: RejectUserUseCase;
  let userRepo: jest.Mocked<IUserRepository>;
  let auditRepo: jest.Mocked<IRejectedUserAuditRepository>;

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
      updateStatus: jest.fn(),
      updateRole: jest.fn(),
      updatePassword: jest.fn(),
      delete: jest.fn().mockResolvedValue(undefined),
    };

    auditRepo = {
      create: jest.fn().mockResolvedValue({
        id: 'audit-1',
        userIdHash: 'mocked_user_id_hash',
        reason: null,
        rejectedBy: 'admin-1',
        correlationId: 'corr-1',
        createdAt: new Date(),
      }),
    };

    useCase = new RejectUserUseCase(userRepo, auditRepo);
  });

  it('should write anonymized audit and delete a PENDING_APPROVAL user', async () => {
    await useCase.execute({
      userId: 'user-1',
      rejectedBy: 'admin-1',
      correlationId: 'corr-1',
    });

    expect(auditRepo.create).toHaveBeenCalledWith({
      userIdHash: 'mocked_user_id_hash',
      reason: undefined,
      rejectedBy: 'admin-1',
      correlationId: 'corr-1',
    });
    expect(userRepo.delete).toHaveBeenCalledWith('user-1');
  });

  it('should include reason in audit when provided', async () => {
    await useCase.execute({
      userId: 'user-1',
      rejectedBy: 'admin-1',
      correlationId: 'corr-1',
      reason: 'Duplicate account',
    });

    expect(auditRepo.create).toHaveBeenCalledWith(
      expect.objectContaining({ reason: 'Duplicate account' }),
    );
  });

  it('should throw NOT_FOUND when user does not exist', async () => {
    userRepo.findById.mockResolvedValue(null);

    await expect(
      useCase.execute({
        userId: 'nonexistent',
        rejectedBy: 'admin-1',
        correlationId: 'corr-1',
      }),
    ).rejects.toMatchObject({
      code: 'NOT_FOUND',
    });
  });

  it('should throw INVALID_STATUS when user is not PENDING_APPROVAL', async () => {
    userRepo.findById.mockResolvedValue({ ...pendingUser, status: AccountStatus.ACTIVE });

    await expect(
      useCase.execute({
        userId: 'user-1',
        rejectedBy: 'admin-1',
        correlationId: 'corr-1',
      }),
    ).rejects.toMatchObject({
      code: 'INVALID_STATUS',
    });
  });

  it('should create audit record before deleting user PII', async () => {
    const callOrder: string[] = [];
    auditRepo.create.mockImplementation((..._args) => {
      callOrder.push('audit');
      return Promise.resolve({
        id: 'audit-1',
        userIdHash: 'mocked_user_id_hash',
        reason: null,
        rejectedBy: 'admin-1',
        correlationId: 'corr-1',
        createdAt: new Date(),
      });
    });
    userRepo.delete.mockImplementation((..._args) => {
      callOrder.push('delete');
      return Promise.resolve();
    });

    await useCase.execute({
      userId: 'user-1',
      rejectedBy: 'admin-1',
      correlationId: 'corr-1',
    });

    expect(callOrder).toEqual(['audit', 'delete']);
  });
});
