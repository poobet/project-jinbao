/**
 * RejectedUserAudit domain entity.
 * CRITICAL: Zero framework imports. No NestJS, no Prisma, no RabbitMQ.
 * This is pure domain logic — infrastructure adapters map to/from this type.
 *
 * Anonymized audit trail written when rejectUser is executed
 * and pending-user PII is hard-deleted.
 */
export interface RejectedUserAudit {
  readonly id: string;
  readonly userIdHash: string;
  readonly reason: string | null;
  readonly rejectedBy: string;
  readonly correlationId: string;
  readonly createdAt: Date;
}
