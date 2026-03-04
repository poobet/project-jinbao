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
import {
  type ISystemConfigRepository,
  SYSTEM_CONFIG_REPOSITORY,
} from '../../domain/repositories/system-config-repository.interface';
import { AccountStatus } from '../../domain/entities/user.entity';
import { validatePassword } from '../utils/password-validator';

export interface RegisterUserInput {
  readonly username: string;
  readonly email: string;
  readonly password: string;
  readonly firstName: string;
  readonly lastName: string;
}

export interface RegisterUserResult {
  readonly success: boolean;
  readonly message: string;
  readonly requiresApproval: boolean;
}

@Injectable()
export class RegisterUserUseCase {
  constructor(
    @Inject(USER_REPOSITORY)
    private readonly userRepository: IUserRepository,
    @Inject(ROLE_REPOSITORY)
    private readonly roleRepository: IRoleRepository,
    @Inject(SYSTEM_CONFIG_REPOSITORY)
    private readonly systemConfigRepository: ISystemConfigRepository,
  ) {}

  async execute(input: RegisterUserInput): Promise<RegisterUserResult> {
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

    // 4. Read approval config
    const config = await this.systemConfigRepository.findByKey('registrationApprovalRequired');
    const approvalRequired = config ? config.value === 'true' : true;

    // 5. Find default USER role
    const userRole = await this.roleRepository.findByName('USER');
    if (!userRole) {
      const error: StandardizedError = {
        code: ErrorCode.INTERNAL_ERROR,
        message: 'Default USER role not found. Please run seed.',
      };
      throw error;
    }

    // 6. Hash password
    const passwordHash = await bcrypt.hash(input.password, 12);

    // 7. Create user
    const status = approvalRequired ? AccountStatus.PENDING_APPROVAL : AccountStatus.ACTIVE;
    await this.userRepository.create({
      username: input.username,
      email: input.email,
      passwordHash,
      firstName: input.firstName,
      lastName: input.lastName,
      status,
      roleId: userRole.id,
    });

    return {
      success: true,
      message: approvalRequired
        ? 'Registration submitted. Your account is pending admin approval.'
        : 'Registration successful. You can now log in.',
      requiresApproval: approvalRequired,
    };
  }
}
