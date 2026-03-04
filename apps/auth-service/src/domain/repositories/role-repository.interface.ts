import type { Role } from '../entities/role.entity';

/**
 * RoleRepository interface — defines the persistence contract for the Role domain.
 * CRITICAL: Zero Prisma/database imports here. Infrastructure layer implements this.
 */
export interface IRoleRepository {
  findById(id: string): Promise<Role | null>;
  findByName(name: string): Promise<Role | null>;
  create(input: CreateRoleInput): Promise<Role>;
  delete(id: string): Promise<void>;
  countUsersByRoleId(roleId: string): Promise<number>;
}

export interface CreateRoleInput {
  readonly name: string;
  readonly description?: string;
  readonly isSystem?: boolean;
}

/**
 * DI injection token for the role repository.
 */
export const ROLE_REPOSITORY = Symbol('IRoleRepository');
