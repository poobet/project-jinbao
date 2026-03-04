import { Inject, Injectable } from '@nestjs/common';
import type { StandardizedError } from '@project-jinbao/types';
import { ErrorCode } from '@project-jinbao/types';
import {
  type IUserRepository,
  USER_REPOSITORY,
} from '../../domain/repositories/user-repository.interface';
import {
  type IRefreshTokenRepository,
  REFRESH_TOKEN_REPOSITORY,
} from '../../domain/repositories/refresh-token-repository.interface';
import { AccountStatus, type User } from '../../domain/entities/user.entity';

@Injectable()
export class DeactivateUserUseCase {
  constructor(
    @Inject(USER_REPOSITORY)
    private readonly userRepository: IUserRepository,
    @Inject(REFRESH_TOKEN_REPOSITORY)
    private readonly refreshTokenRepository: IRefreshTokenRepository,
  ) {}

  async execute(userId: string): Promise<User> {
    // 1. Find user
    const user = await this.userRepository.findById(userId);
    if (!user) {
      const error: StandardizedError = {
        code: ErrorCode.NOT_FOUND,
        message: `User '${userId}' not found.`,
      };
      throw error;
    }

    // 2. Revoke all refresh tokens (immediate session invalidation)
    await this.refreshTokenRepository.revokeAllByUserId(userId);

    // 3. Set status to DEACTIVATED
    return this.userRepository.updateStatus(userId, AccountStatus.DEACTIVATED);
  }
}
