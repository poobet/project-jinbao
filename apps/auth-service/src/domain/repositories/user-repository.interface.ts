import type { User, CreateUserInput } from '../entities/user.entity';
import type { AccountStatus } from '../entities/user.entity';

/**
 * UserRepository interface — defines the persistence contract for the User domain.
 * CRITICAL: Zero Prisma/database imports here. Infrastructure layer implements this.
 */
export interface IUserRepository {
  findById(id: string): Promise<User | null>;
  findByEmail(email: string): Promise<User | null>;
  findByUsername(username: string): Promise<User | null>;
  create(input: CreateUserInput): Promise<User>;
  updateStatus(id: string, status: AccountStatus): Promise<User>;
  updateRole(id: string, roleId: string): Promise<User>;
  updatePassword(id: string, passwordHash: string, passwordChangedAt: Date): Promise<User>;
  delete(id: string): Promise<void>;
}

/**
 * DI injection token for the user repository.
 */
export const USER_REPOSITORY = Symbol('IUserRepository');
