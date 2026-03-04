import { Inject, Injectable } from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import * as crypto from 'crypto';
import type { StandardizedError } from '@project-jinbao/types';
import { ErrorCode } from '@project-jinbao/types';
import { AccountStatus } from '../../domain/entities/user.entity';
import {
  type IUserRepository,
  USER_REPOSITORY,
} from '../../domain/repositories/user-repository.interface';
import {
  type IRefreshTokenRepository,
  REFRESH_TOKEN_REPOSITORY,
} from '../../domain/repositories/refresh-token-repository.interface';
import {
  type IRoleRepository,
  ROLE_REPOSITORY,
} from '../../domain/repositories/role-repository.interface';
import { isPasswordExpired } from '../utils/password-validator';

export interface RefreshTokenInput {
  readonly token: string;
}

export interface RefreshTokenResult {
  readonly accessToken: string;
  readonly refreshToken: string;
}

@Injectable()
export class RefreshTokenUseCase {
  constructor(
    @Inject(REFRESH_TOKEN_REPOSITORY)
    private readonly refreshTokenRepository: IRefreshTokenRepository,
    @Inject(USER_REPOSITORY)
    private readonly userRepository: IUserRepository,
    private readonly jwtService: JwtService,
    @Inject(ROLE_REPOSITORY)
    private readonly roleRepository?: IRoleRepository,
  ) {}

  async execute(input: RefreshTokenInput): Promise<RefreshTokenResult> {
    // 1. Hash the incoming token
    const tokenHash = crypto.createHash('sha256').update(input.token).digest('hex');

    // 2. Find token record
    const tokenRecord = await this.refreshTokenRepository.findByTokenHash(tokenHash);
    if (!tokenRecord) {
      const error: StandardizedError = {
        code: ErrorCode.INVALID_REFRESH_TOKEN,
        message: 'Invalid refresh token.',
      };
      throw error;
    }

    // 3. Check if token is revoked (replay detection)
    if (tokenRecord.isRevoked) {
      // Replay detected — revoke entire family
      await this.refreshTokenRepository.revokeByFamily(tokenRecord.familyId);
      const error: StandardizedError = {
        code: ErrorCode.REFRESH_TOKEN_REVOKED,
        message: 'Refresh token has been revoked. All related sessions have been terminated.',
      };
      throw error;
    }

    // 4. Check if token is expired
    if (tokenRecord.expiresAt < new Date()) {
      const error: StandardizedError = {
        code: ErrorCode.REFRESH_TOKEN_EXPIRED,
        message: 'Refresh token has expired.',
      };
      throw error;
    }

    // 5. Check user status
    const user = await this.userRepository.findById(tokenRecord.userId);
    if (!user || user.status === AccountStatus.DEACTIVATED) {
      const error: StandardizedError = {
        code: ErrorCode.ACCOUNT_DISABLED,
        message: 'Your account has been deactivated.',
      };
      throw error;
    }

    // 6. Revoke used token
    await this.refreshTokenRepository.revokeById(tokenRecord.id);

    // 7. Look up role name
    let roleName = 'USER';
    if (this.roleRepository) {
      const role = await this.roleRepository.findById(user.roleId);
      if (role) {
        roleName = role.name;
      }
    }

    // 8. Check password expiration
    const passwordExpired = isPasswordExpired(user.passwordChangedAt);

    // 9. Issue new access token
    const accessToken = this.jwtService.sign({
      sub: user.id,
      email: user.email,
      role: roleName,
      passwordExpired,
    });

    // 10. Issue new refresh token with same familyId
    const rawRefreshToken = crypto.randomBytes(32).toString('hex');
    const newTokenHash = crypto.createHash('sha256').update(rawRefreshToken).digest('hex');
    const expiresAt = new Date(Date.now() + 7 * 24 * 60 * 60 * 1000); // 7 days

    await this.refreshTokenRepository.create({
      tokenHash: newTokenHash,
      userId: user.id,
      familyId: tokenRecord.familyId,
      expiresAt,
    });

    return {
      accessToken,
      refreshToken: rawRefreshToken,
    };
  }
}
