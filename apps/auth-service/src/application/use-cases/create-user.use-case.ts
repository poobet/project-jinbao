import { Inject, Injectable } from '@nestjs/common';
import * as bcrypt from 'bcrypt';
import type { StandardizedError } from '@project-jinbao/types';
import { ErrorCode } from '@project-jinbao/types';
import {
  type IUserRepository,
  USER_REPOSITORY,
} from '../../domain/repositories/user-repository.interface';
import {
  type IRoleRepository,
  ROLE_REPOSITORY,
} from '../../domain/repositories/role-repository.interface';
import { AccountStatus, type User } from '../../domain/entities/user.entity';
import { validatePassword } from '../utils/password-validator';

export interface CreateUserInput {
  readonly username: string;
  readonly email: string;
  readonly password: string;
  readonly firstName: string;
  readonly lastName: string;
  readonly roleId: string;
}

@Injectable()
export class CreateUserUseCase {
  constructor(
    @Inject(USER_REPOSITORY)
    private readonly userRepository: IUserRepository,
    @Inject(ROLE_REPOSITORY)
    private readonly roleRepository: IRoleRepository,
  ) {}

  async execute(input: CreateUserInput): Promise<User> {
    // 1. Validate password complexity
    validatePassword(input.password);

    // 2. Check duplicate email
    const existingByEmail = await this.userRepository.findByEmail(input.email);
    if (existingByEmail) {
      const error: StandardizedError = {
        code: ErrorCode.USER_ALREADY_EXISTS,
        message: `A user with email '${input.email}' already exists.`,
      };
      throw error;
    }

    // 3. Check duplicate username
    const existingByUsername = await this.userRepository.findByUsername(input.username);
    if (existingByUsername) {
      const error: StandardizedError = {
        code: ErrorCode.USER_ALREADY_EXISTS,
        message: `A user with username '${input.username}' already exists.`,
      };
      throw error;
    }

    // 4. Verify role exists
    const role = await this.roleRepository.findById(input.roleId);
    if (!role) {
      const error: StandardizedError = {
        code: ErrorCode.NOT_FOUND,
        message: `Role '${input.roleId}' not found.`,
      };
      throw error;
    }

    // 5. Hash password
    const passwordHash = await bcrypt.hash(input.password, 12);

    // 6. Create user with ACTIVE status (admin-created users skip approval)
    return this.userRepository.create({
      username: input.username,
      email: input.email,
      passwordHash,
      firstName: input.firstName,
      lastName: input.lastName,
      status: AccountStatus.ACTIVE,
      roleId: input.roleId,
    });
  }
}
