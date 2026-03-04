/**
 * Role domain entity.
 * CRITICAL: Zero framework imports. No NestJS, no Prisma, no RabbitMQ.
 * This is pure domain logic — infrastructure adapters map to/from this type.
 */
export interface Role {
  readonly id: string;
  readonly name: string;
  readonly description: string | null;
  readonly isSystem: boolean;
  readonly createdAt: Date;
  readonly updatedAt: Date;
}
