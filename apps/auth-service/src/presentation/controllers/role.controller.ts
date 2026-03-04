import { Controller } from '@nestjs/common';
import { MessagePattern, Payload, Ctx, RmqContext } from '@nestjs/microservices';
import { PinoLogger } from 'nestjs-pino';
import { RolePatterns } from '@project-jinbao/types';
import type { StandardizedError } from '@project-jinbao/types';
import { isStandardizedError } from '@project-jinbao/types';
import { CreateRoleUseCase } from '../../application/use-cases/create-role.use-case';
import { AssignRoleUseCase } from '../../application/use-cases/assign-role.use-case';
import { DeleteRoleUseCase } from '../../application/use-cases/delete-role.use-case';

interface AuthMessageHeaders {
  correlationId?: string;
  userId?: string;
  role?: string;
}

interface RmqMessageProperties {
  headers?: AuthMessageHeaders;
}

@Controller()
export class RoleController {
  constructor(
    private readonly createRoleUseCase: CreateRoleUseCase,
    private readonly assignRoleUseCase: AssignRoleUseCase,
    private readonly deleteRoleUseCase: DeleteRoleUseCase,
    private readonly logger: PinoLogger,
  ) {}

  @MessagePattern(RolePatterns.CREATE)
  async createRole(
    @Payload() payload: { name: string; description?: string },
    @Ctx() context: RmqContext,
  ): Promise<unknown> {
    const headers = this.extractHeaders(context);
    this.logger.info({ correlationId: headers.correlationId }, 'Processing role.create');

    const channel = context.getChannelRef() as { ack: (msg: unknown) => void };
    const originalMsg = context.getMessage();

    try {
      const result = await this.createRoleUseCase.execute(payload);
      channel.ack(originalMsg);
      return {
        id: result.id,
        name: result.name,
        description: result.description,
        isSystem: result.isSystem,
      };
    } catch (err: unknown) {
      channel.ack(originalMsg);
      return this.handleError(err);
    }
  }

  @MessagePattern(RolePatterns.ASSIGN)
  async assignRole(
    @Payload() payload: { userId: string; roleId: string },
    @Ctx() context: RmqContext,
  ): Promise<unknown> {
    const headers = this.extractHeaders(context);
    this.logger.info({ correlationId: headers.correlationId }, 'Processing role.assign');

    const channel = context.getChannelRef() as { ack: (msg: unknown) => void };
    const originalMsg = context.getMessage();

    try {
      const result = await this.assignRoleUseCase.execute(payload);
      channel.ack(originalMsg);
      return {
        id: result.id,
        username: result.username,
        email: result.email,
        roleId: result.roleId,
      };
    } catch (err: unknown) {
      channel.ack(originalMsg);
      return this.handleError(err);
    }
  }

  @MessagePattern(RolePatterns.DELETE)
  async deleteRole(
    @Payload() payload: { roleId: string },
    @Ctx() context: RmqContext,
  ): Promise<unknown> {
    const headers = this.extractHeaders(context);
    this.logger.info({ correlationId: headers.correlationId }, 'Processing role.delete');

    const channel = context.getChannelRef() as { ack: (msg: unknown) => void };
    const originalMsg = context.getMessage();

    try {
      await this.deleteRoleUseCase.execute(payload.roleId);
      channel.ack(originalMsg);
      return { success: true };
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
