/**
 * SystemConfig domain entity.
 * CRITICAL: Zero framework imports. No NestJS, no Prisma, no RabbitMQ.
 * This is pure domain logic — infrastructure adapters map to/from this type.
 */
export interface SystemConfig {
  readonly id: string;
  readonly key: string;
  readonly value: string;
  readonly createdAt: Date;
  readonly updatedAt: Date;
}
