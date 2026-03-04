import { Inject, Injectable } from '@nestjs/common';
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
import type { User } from '../../domain/entities/user.entity';

export interface AssignRoleInput {
  readonly userId: string;
  readonly roleId: string;
}

@Injectable()
export class AssignRoleUseCase {
  constructor(
    @Inject(USER_REPOSITORY)
    private readonly userRepository: IUserRepository,
    @Inject(ROLE_REPOSITORY)
    private readonly roleRepository: IRoleRepository,
  ) {}

  async execute(input: AssignRoleInput): Promise<User> {
    // 1. Verify user exists
    const user = await this.userRepository.findById(input.userId);
    if (!user) {
      const error: StandardizedError = {
        code: ErrorCode.NOT_FOUND,
        message: `User '${input.userId}' not found.`,
      };
      throw error;
    }

    // 2. Verify role exists
    const role = await this.roleRepository.findById(input.roleId);
    if (!role) {
      const error: StandardizedError = {
        code: ErrorCode.NOT_FOUND,
        message: `Role '${input.roleId}' not found.`,
      };
      throw error;
    }

    // 3. Update user's role
    return this.userRepository.updateRole(input.userId, input.roleId);
  }
}
