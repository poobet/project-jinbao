/**
 * User domain entity.
 * CRITICAL: Zero framework imports. No NestJS, no Prisma, no RabbitMQ.
 * This is pure domain logic — infrastructure adapters map to/from this type.
 */

export enum AccountStatus {
  PENDING_APPROVAL = 'PENDING_APPROVAL',
  ACTIVE = 'ACTIVE',
  DEACTIVATED = 'DEACTIVATED',
}

export interface User {
  readonly id: string;
  readonly username: string;
  readonly email: string;
  readonly passwordHash: string;
  readonly firstName: string;
  readonly lastName: string;
  readonly status: AccountStatus;
  readonly roleId: string;
  readonly passwordChangedAt: Date;
  readonly createdAt: Date;
  readonly updatedAt: Date;
}

/**
 * Input for creating a new User.
 */
export interface CreateUserInput {
  readonly username: string;
  readonly email: string;
  readonly passwordHash: string;
  readonly firstName: string;
  readonly lastName: string;
  readonly status: AccountStatus;
  readonly roleId: string;
}
