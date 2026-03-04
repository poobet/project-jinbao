import { Inject, Injectable } from '@nestjs/common';
import * as crypto from 'crypto';
import type { StandardizedError } from '@project-jinbao/types';
import { ErrorCode } from '@project-jinbao/types';
import {
  type IUserRepository,
  USER_REPOSITORY,
} from '../../domain/repositories/user-repository.interface';
import {
  type IRejectedUserAuditRepository,
  REJECTED_USER_AUDIT_REPOSITORY,
} from '../../domain/repositories/rejected-user-audit-repository.interface';
import { AccountStatus } from '../../domain/entities/user.entity';

export interface RejectUserInput {
  readonly userId: string;
  readonly rejectedBy: string;
  readonly correlationId: string;
  readonly reason?: string;
}

@Injectable()
export class RejectUserUseCase {
  constructor(
    @Inject(USER_REPOSITORY)
    private readonly userRepository: IUserRepository,
    @Inject(REJECTED_USER_AUDIT_REPOSITORY)
    private readonly rejectedUserAuditRepository: IRejectedUserAuditRepository,
  ) {}

  async execute(input: RejectUserInput): Promise<void> {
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

    // 3. Create anonymized audit record (hash userId for non-PII traceability)
    const userIdHash = crypto.createHash('sha256').update(user.id).digest('hex');
    await this.rejectedUserAuditRepository.create({
      userIdHash,
      reason: input.reason,
      rejectedBy: input.rejectedBy,
      correlationId: input.correlationId,
    });

    // 4. Hard-delete user PII
    await this.userRepository.delete(input.userId);
  }
}
