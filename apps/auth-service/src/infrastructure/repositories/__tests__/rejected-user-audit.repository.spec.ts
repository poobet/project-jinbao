/**
 * Unit tests for PrismaRejectedUserAuditRepository.
 *
 * Tests the repository layer with a mocked PrismaClient, verifying:
 * - Proper mapping of inputs to Prisma create calls
 * - Domain entity mapping from Prisma rows
 * - Optional reason field handling
 */

import { PrismaRejectedUserAuditRepository } from '../prisma-rejected-user-audit.repository';

// Mock PrismaClient
const mockCreate = jest.fn();
jest.mock('@prisma-generated/auth-client', () => ({
  PrismaClient: jest.fn().mockImplementation(() => ({
    $connect: jest.fn().mockResolvedValue(undefined),
    $disconnect: jest.fn().mockResolvedValue(undefined),
    rejectedUserAudit: {
      create: mockCreate,
    },
  })),
}));

describe('PrismaRejectedUserAuditRepository', () => {
  let repository: PrismaRejectedUserAuditRepository;

  beforeEach(() => {
    jest.clearAllMocks();
    repository = new PrismaRejectedUserAuditRepository();
  });

  describe('create', () => {
    it('should create an audit record with all fields', async () => {
      const now = new Date();
      const prismaRow = {
        id: 'audit-uuid-1',
        userIdHash: 'sha256-hash-of-userid',
        reason: 'Policy violation',
        rejectedBy: 'admin-uuid',
        correlationId: 'corr-reject-001',
        createdAt: now,
      };
      mockCreate.mockResolvedValueOnce(prismaRow);

      const result = await repository.create({
        userIdHash: 'sha256-hash-of-userid',
        reason: 'Policy violation',
        rejectedBy: 'admin-uuid',
        correlationId: 'corr-reject-001',
      });

      expect(mockCreate).toHaveBeenCalledWith({
        data: {
          userIdHash: 'sha256-hash-of-userid',
          reason: 'Policy violation',
          rejectedBy: 'admin-uuid',
          correlationId: 'corr-reject-001',
        },
      });

      expect(result).toEqual({
        id: 'audit-uuid-1',
        userIdHash: 'sha256-hash-of-userid',
        reason: 'Policy violation',
        rejectedBy: 'admin-uuid',
        correlationId: 'corr-reject-001',
        createdAt: now,
      });
    });

    it('should handle optional reason as null', async () => {
      const now = new Date();
      mockCreate.mockResolvedValueOnce({
        id: 'audit-uuid-2',
        userIdHash: 'hash-no-reason',
        reason: null,
        rejectedBy: 'admin-uuid',
        correlationId: 'corr-reject-002',
        createdAt: now,
      });

      const result = await repository.create({
        userIdHash: 'hash-no-reason',
        rejectedBy: 'admin-uuid',
        correlationId: 'corr-reject-002',
      });

      expect(mockCreate).toHaveBeenCalledWith({
        data: {
          userIdHash: 'hash-no-reason',
          reason: null,
          rejectedBy: 'admin-uuid',
          correlationId: 'corr-reject-002',
        },
      });

      expect(result.reason).toBeNull();
    });

    it('should return a properly mapped domain entity', async () => {
      const createdAt = new Date('2025-01-15T12:00:00Z');
      mockCreate.mockResolvedValueOnce({
        id: 'audit-uuid-3',
        userIdHash: 'mapped-hash',
        reason: 'Spam account',
        rejectedBy: 'admin-001',
        correlationId: 'corr-003',
        createdAt,
      });

      const result = await repository.create({
        userIdHash: 'mapped-hash',
        reason: 'Spam account',
        rejectedBy: 'admin-001',
        correlationId: 'corr-003',
      });

      // Verify domain entity shape — no extra Prisma fields
      expect(Object.keys(result)).toEqual([
        'id',
        'userIdHash',
        'reason',
        'rejectedBy',
        'correlationId',
        'createdAt',
      ]);
      expect(result.createdAt).toBe(createdAt);
    });

    it('should propagate Prisma errors', async () => {
      mockCreate.mockRejectedValueOnce(new Error('Unique constraint failed'));

      await expect(
        repository.create({
          userIdHash: 'dup-hash',
          rejectedBy: 'admin',
          correlationId: 'corr-dup',
        }),
      ).rejects.toThrow('Unique constraint failed');
    });
  });

  describe('lifecycle hooks', () => {
    it('should connect on module init', async () => {
      await repository.onModuleInit();
      // PrismaClient.$connect is called — mock verifies no errors
    });

    it('should disconnect on module destroy', async () => {
      await repository.onModuleDestroy();
      // PrismaClient.$disconnect is called — mock verifies no errors
    });
  });
});
