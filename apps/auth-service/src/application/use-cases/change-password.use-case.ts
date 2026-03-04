import { Inject, Injectable } from '@nestjs/common';
import * as bcrypt from 'bcrypt';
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
import { validatePassword } from '../utils/password-validator';

export interface ChangePasswordInput {
  readonly userId: string;
  readonly currentPassword: string;
  readonly newPassword: string;
}

export interface ChangePasswordResult {
  readonly success: boolean;
}

@Injectable()
export class ChangePasswordUseCase {
  constructor(
    @Inject(USER_REPOSITORY)
    private readonly userRepository: IUserRepository,
    @Inject(REFRESH_TOKEN_REPOSITORY)
    private readonly refreshTokenRepository: IRefreshTokenRepository,
  ) {}

  async execute(input: ChangePasswordInput): Promise<ChangePasswordResult> {
    // 1. Find user
    const user = await this.userRepository.findById(input.userId);
    if (!user) {
      const error: StandardizedError = {
        code: ErrorCode.NOT_FOUND,
        message: 'User not found.',
      };
      throw error;
    }

    // 2. Verify current password
    const passwordMatch = await bcrypt.compare(input.currentPassword, user.passwordHash);
    if (!passwordMatch) {
      const error: StandardizedError = {
        code: ErrorCode.INVALID_CREDENTIALS,
        message: 'Current password is incorrect.',
      };
      throw error;
    }

    // 3. Validate new password complexity
    validatePassword(input.newPassword);

    // 4. Hash new password
    const newPasswordHash = await bcrypt.hash(input.newPassword, 12);

    // 5. Update user password and passwordChangedAt
    const passwordChangedAt = new Date();
    await this.userRepository.updatePassword(user.id, newPasswordHash, passwordChangedAt);

    // 6. Revoke all refresh tokens
    await this.refreshTokenRepository.revokeAllByUserId(user.id);

    return { success: true };
  }
}
