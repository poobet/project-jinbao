import { Inject, Injectable } from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import * as bcrypt from 'bcrypt';
import * as crypto from 'crypto';
import type { StandardizedError } from '@project-jinbao/types';
import { ErrorCode } from '@project-jinbao/types';
import type { User } from '../../domain/entities/user.entity';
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

export interface LoginInput {
  readonly email: string;
  readonly password: string;
}

export interface LoginResult {
  readonly accessToken: string;
  readonly refreshToken: string;
  readonly passwordExpired: boolean;
}

@Injectable()
export class LoginUseCase {
  constructor(
    @Inject(USER_REPOSITORY)
    private readonly userRepository: IUserRepository,
    @Inject(REFRESH_TOKEN_REPOSITORY)
    private readonly refreshTokenRepository: IRefreshTokenRepository,
    private readonly jwtService: JwtService,
    @Inject(ROLE_REPOSITORY)
    private readonly roleRepository?: IRoleRepository,
  ) {}

  async execute(input: LoginInput): Promise<LoginResult> {
    // 1. Find user by email
    const user = await this.userRepository.findByEmail(input.email);
    if (!user) {
      const error: StandardizedError = {
        code: ErrorCode.INVALID_CREDENTIALS,
        message: 'Invalid email or password.',
      };
      throw error;
    }

    // 2. Check account status
    this.checkAccountStatus(user);

    // 3. Verify password with bcrypt
    const passwordMatch = await bcrypt.compare(input.password, user.passwordHash);
    if (!passwordMatch) {
      const error: StandardizedError = {
        code: ErrorCode.INVALID_CREDENTIALS,
        message: 'Invalid email or password.',
      };
      throw error;
    }

    // 4. Check password expiration (90 days)
    const passwordExpired = isPasswordExpired(user.passwordChangedAt);

    // 5. Look up role name
    let roleName = 'USER';
    if (this.roleRepository) {
      const role = await this.roleRepository.findById(user.roleId);
      if (role) {
        roleName = role.name;
      }
    }

    // 6. Sign JWT with claims
    const accessToken = this.jwtService.sign({
      sub: user.id,
      email: user.email,
      role: roleName,
      passwordExpired,
    });

    // 7. Create refresh token
    const rawRefreshToken = crypto.randomBytes(32).toString('hex');
    const tokenHash = crypto.createHash('sha256').update(rawRefreshToken).digest('hex');
    const familyId = crypto.randomUUID();
    const expiresAt = new Date(Date.now() + 7 * 24 * 60 * 60 * 1000); // 7 days

    await this.refreshTokenRepository.create({
      tokenHash,
      userId: user.id,
      familyId,
      expiresAt,
    });

    return {
      accessToken,
      refreshToken: rawRefreshToken,
      passwordExpired,
    };
  }

  private checkAccountStatus(user: User): void {
    if (user.status === AccountStatus.PENDING_APPROVAL) {
      const error: StandardizedError = {
        code: ErrorCode.ACCOUNT_PENDING_APPROVAL,
        message: 'Your account is pending approval.',
      };
      throw error;
    }

    if (user.status === AccountStatus.DEACTIVATED) {
      const error: StandardizedError = {
        code: ErrorCode.ACCOUNT_DISABLED,
        message: 'Your account has been deactivated.',
      };
      throw error;
    }
  }
}
