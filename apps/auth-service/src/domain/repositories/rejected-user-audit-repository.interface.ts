import type { RejectedUserAudit } from '../entities/rejected-user-audit.entity';

/**
 * RejectedUserAuditRepository interface — defines the persistence contract for rejection audits.
 * CRITICAL: Zero Prisma/database imports here. Infrastructure layer implements this.
 */
export interface IRejectedUserAuditRepository {
  create(input: CreateRejectedUserAuditInput): Promise<RejectedUserAudit>;
}

export interface CreateRejectedUserAuditInput {
  readonly userIdHash: string;
  readonly reason?: string;
  readonly rejectedBy: string;
  readonly correlationId: string;
}

/**
 * DI injection token for the rejected user audit repository.
 */
export const REJECTED_USER_AUDIT_REPOSITORY = Symbol('IRejectedUserAuditRepository');
