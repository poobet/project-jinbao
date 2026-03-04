/**
 * RefreshToken domain entity.
 * CRITICAL: Zero framework imports. No NestJS, no Prisma, no RabbitMQ.
 * This is pure domain logic — infrastructure adapters map to/from this type.
 */
export interface RefreshToken {
  readonly id: string;
  readonly tokenHash: string;
  readonly userId: string;
  readonly familyId: string;
  readonly isRevoked: boolean;
  readonly expiresAt: Date;
  readonly createdAt: Date;
}
