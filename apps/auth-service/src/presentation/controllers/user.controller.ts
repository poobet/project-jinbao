import { Controller } from '@nestjs/common';
import { MessagePattern, Payload, Ctx, RmqContext } from '@nestjs/microservices';
import { PinoLogger } from 'nestjs-pino';
import { UserPatterns } from '@project-jinbao/types';
import type { StandardizedError } from '@project-jinbao/types';
import { isStandardizedError } from '@project-jinbao/types';
import { CreateUserUseCase } from '../../application/use-cases/create-user.use-case';
import { ApproveUserUseCase } from '../../application/use-cases/approve-user.use-case';
import { RejectUserUseCase } from '../../application/use-cases/reject-user.use-case';
import { DeactivateUserUseCase } from '../../application/use-cases/deactivate-user.use-case';

interface AuthMessageHeaders {
  correlationId?: string;
  userId?: string;
  role?: string;
}

interface RmqMessageProperties {
  headers?: AuthMessageHeaders;
}

@Controller()
export class UserController {
  constructor(
    private readonly createUserUseCase: CreateUserUseCase,
    private readonly approveUserUseCase: ApproveUserUseCase,
    private readonly rejectUserUseCase: RejectUserUseCase,
    private readonly deactivateUserUseCase: DeactivateUserUseCase,
    private readonly logger: PinoLogger,
  ) {}

  @MessagePattern(UserPatterns.CREATE)
  async createUser(
    @Payload()
    payload: {
      username: string;
      email: string;
      password: string;
      firstName: string;
      lastName: string;
      roleId: string;
    },
    @Ctx() context: RmqContext,
  ): Promise<unknown> {
    const headers = this.extractHeaders(context);
    this.logger.info({ correlationId: headers.correlationId }, 'Processing user.create');

    const channel = context.getChannelRef() as { ack: (msg: unknown) => void };
    const originalMsg = context.getMessage();

    try {
      const result = await this.createUserUseCase.execute(payload);
      channel.ack(originalMsg);
      return {
        id: result.id,
        username: result.username,
        email: result.email,
        status: result.status,
      };
    } catch (err: unknown) {
      channel.ack(originalMsg);
      return this.handleError(err);
    }
  }

  @MessagePattern(UserPatterns.APPROVE)
  async approveUser(
    @Payload() payload: { userId: string; roleId?: string },
    @Ctx() context: RmqContext,
  ): Promise<unknown> {
    const headers = this.extractHeaders(context);
    this.logger.info({ correlationId: headers.correlationId }, 'Processing user.approve');

    const channel = context.getChannelRef() as { ack: (msg: unknown) => void };
    const originalMsg = context.getMessage();

    try {
      const result = await this.approveUserUseCase.execute(payload);
      channel.ack(originalMsg);
      return {
        id: result.id,
        username: result.username,
        email: result.email,
        status: result.status,
      };
    } catch (err: unknown) {
      channel.ack(originalMsg);
      return this.handleError(err);
    }
  }

  @MessagePattern(UserPatterns.REJECT)
  async rejectUser(
    @Payload() payload: { userId: string; reason?: string },
    @Ctx() context: RmqContext,
  ): Promise<unknown> {
    const headers = this.extractHeaders(context);
    this.logger.info({ correlationId: headers.correlationId }, 'Processing user.reject');

    const channel = context.getChannelRef() as { ack: (msg: unknown) => void };
    const originalMsg = context.getMessage();

    try {
      await this.rejectUserUseCase.execute({
        userId: payload.userId,
        rejectedBy: headers.userId ?? 'unknown',
        correlationId: headers.correlationId ?? 'unknown',
        reason: payload.reason,
      });
      channel.ack(originalMsg);
      return { success: true };
    } catch (err: unknown) {
      channel.ack(originalMsg);
      return this.handleError(err);
    }
  }

  @MessagePattern(UserPatterns.DEACTIVATE)
  async deactivateUser(
    @Payload() payload: { userId: string },
    @Ctx() context: RmqContext,
  ): Promise<unknown> {
    const headers = this.extractHeaders(context);
    this.logger.info({ correlationId: headers.correlationId }, 'Processing user.deactivate');

    const channel = context.getChannelRef() as { ack: (msg: unknown) => void };
    const originalMsg = context.getMessage();

    try {
      const result = await this.deactivateUserUseCase.execute(payload.userId);
      channel.ack(originalMsg);
      return {
        id: result.id,
        username: result.username,
        email: result.email,
        status: result.status,
      };
    } catch (err: unknown) {
      channel.ack(originalMsg);
      return this.handleError(err);
    }
  }

  private extractHeaders(context: RmqContext): AuthMessageHeaders {
    const msg = context.getMessage();
    const props = msg.properties as RmqMessageProperties;
    const headers: AuthMessageHeaders = props.headers ?? {};
    return {
      correlationId: headers.correlationId ?? 'unknown',
      userId: headers.userId,
      role: headers.role,
    };
  }

  private handleError(err: unknown): { error: StandardizedError } {
    if (isStandardizedError(err)) {
      return { error: err };
    }
    const fallback: StandardizedError = { code: 'INTERNAL_ERROR', message: 'Unexpected error' };
    return { error: fallback };
  }
}
