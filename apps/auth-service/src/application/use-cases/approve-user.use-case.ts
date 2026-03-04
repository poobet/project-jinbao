import { Inject, Injectable } from '@nestjs/common';
import type { StandardizedError } from '@project-jinbao/types';
import { ErrorCode } from '@project-jinbao/types';
import {
  type IUserRepository,
  USER_REPOSITORY,
} from '../../domain/repositories/user-repository.interface';
import { AccountStatus, type User } from '../../domain/entities/user.entity';

export interface ApproveUserInput {
  readonly userId: string;
  readonly roleId?: string;
}

@Injectable()
export class ApproveUserUseCase {
  constructor(
    @Inject(USER_REPOSITORY)
    private readonly userRepository: IUserRepository,
  ) {}

  async execute(input: ApproveUserInput): Promise<User> {
    // 1. Find user
    const user = await this.userRepository.findById(input.userId);
    if (!user) {
      const error: StandardizedError = {
        code: ErrorCode.NOT_FOUND,
        message: `User '${input.userId}' not found.`,
      };
      throw error;
    }

    // 2. Verify PENDING_APPROVAL status
    if (user.status !== AccountStatus.PENDING_APPROVAL) {
      const error: StandardizedError = {
        code: ErrorCode.INVALID_STATUS,
        message: `User status is '${user.status}', expected 'PENDING_APPROVAL'.`,
      };
      throw error;
    }

    // 3. Optionally update role
    if (input.roleId) {
      await this.userRepository.updateRole(input.userId, input.roleId);
    }

    // 4. Set status to ACTIVE
    return this.userRepository.updateStatus(input.userId, AccountStatus.ACTIVE);
  }
}
