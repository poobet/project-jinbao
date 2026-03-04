import { Inject, Injectable } from '@nestjs/common';
import type { StandardizedError } from '@project-jinbao/types';
import { ErrorCode } from '@project-jinbao/types';
import {
  type IRoleRepository,
  ROLE_REPOSITORY,
} from '../../domain/repositories/role-repository.interface';

@Injectable()
export class DeleteRoleUseCase {
  constructor(
    @Inject(ROLE_REPOSITORY)
    private readonly roleRepository: IRoleRepository,
  ) {}

  async execute(roleId: string): Promise<void> {
    // 1. Find role
    const role = await this.roleRepository.findById(roleId);
    if (!role) {
      const error: StandardizedError = {
        code: ErrorCode.NOT_FOUND,
        message: `Role '${roleId}' not found.`,
      };
      throw error;
    }

    // 2. Protect system roles
    if (role.isSystem) {
      const error: StandardizedError = {
        code: ErrorCode.SYSTEM_ROLE_PROTECTED,
        message: `System role '${role.name}' cannot be deleted.`,
      };
      throw error;
    }

    // 3. Check if role is in use
    const userCount = await this.roleRepository.countUsersByRoleId(roleId);
    if (userCount > 0) {
      const error: StandardizedError = {
        code: ErrorCode.ROLE_IN_USE,
        message: `Role '${role.name}' is assigned to ${userCount} user(s) and cannot be deleted.`,
      };
      throw error;
    }

    // 4. Delete
    await this.roleRepository.delete(roleId);
  }
}
