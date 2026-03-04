import { Inject, Injectable } from '@nestjs/common';
import * as crypto from 'crypto';
import type { StandardizedError } from '@project-jinbao/types';
import { ErrorCode } from '@project-jinbao/types';
import {
  type IRefreshTokenRepository,
  REFRESH_TOKEN_REPOSITORY,
} from '../../domain/repositories/refresh-token-repository.interface';

export interface LogoutInput {
  readonly userId: string;
  readonly token?: string;
}

export interface LogoutResult {
  readonly success: boolean;
}

@Injectable()
export class LogoutUseCase {
  constructor(
    @Inject(REFRESH_TOKEN_REPOSITORY)
    private readonly refreshTokenRepository: IRefreshTokenRepository,
  ) {}

  async execute(input: LogoutInput): Promise<LogoutResult> {
    if (!input.userId) {
      const error: StandardizedError = {
        code: ErrorCode.AUTH_INVALID_CREDENTIALS,
        message: 'User identity is required for logout.',
      };
      throw error;
    }

    if (input.token) {
      // Revoke the specific token family for targeted session logout
      const tokenHash = crypto.createHash('sha256').update(input.token).digest('hex');
      const tokenRecord = await this.refreshTokenRepository.findByTokenHash(tokenHash);

      if (tokenRecord) {
        await this.refreshTokenRepository.revokeByFamily(tokenRecord.familyId);
      }
    } else {
      // No specific token — revoke all refresh tokens for the user
      await this.refreshTokenRepository.revokeAllByUserId(input.userId);
    }

    return { success: true };
  }
}
