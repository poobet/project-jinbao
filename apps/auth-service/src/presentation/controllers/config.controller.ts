import { Controller } from '@nestjs/common';
import { MessagePattern, Payload, Ctx, RmqContext } from '@nestjs/microservices';
import { PinoLogger } from 'nestjs-pino';
import { ConfigPatterns } from '@project-jinbao/types';
import type { StandardizedError } from '@project-jinbao/types';
import { isStandardizedError } from '@project-jinbao/types';
import { GetSystemConfigUseCase } from '../../application/use-cases/get-system-config.use-case';
import { UpdateSystemConfigUseCase } from '../../application/use-cases/update-system-config.use-case';

interface AuthMessageHeaders {
  correlationId?: string;
  userId?: string;
  role?: string;
}

interface RmqMessageProperties {
  headers?: AuthMessageHeaders;
}

@Controller()
export class ConfigController {
  constructor(
    private readonly getSystemConfigUseCase: GetSystemConfigUseCase,
    private readonly updateSystemConfigUseCase: UpdateSystemConfigUseCase,
    private readonly logger: PinoLogger,
  ) {}

  @MessagePattern(ConfigPatterns.GET)
  async getConfig(
    @Payload() payload: { key: string },
    @Ctx() context: RmqContext,
  ): Promise<unknown> {
    const headers = this.extractHeaders(context);
    this.logger.info({ correlationId: headers.correlationId }, 'Processing config.get');

    const channel = context.getChannelRef() as { ack: (msg: unknown) => void };
    const originalMsg = context.getMessage();

    try {
      const result = await this.getSystemConfigUseCase.execute(payload.key);
      channel.ack(originalMsg);
      return result;
    } catch (err: unknown) {
      channel.ack(originalMsg);
      return this.handleError(err);
    }
  }

  @MessagePattern(ConfigPatterns.UPDATE)
  async updateConfig(
    @Payload() payload: { key: string; value: string },
    @Ctx() context: RmqContext,
  ): Promise<unknown> {
    const headers = this.extractHeaders(context);
    this.logger.info({ correlationId: headers.correlationId }, 'Processing config.update');

    const channel = context.getChannelRef() as { ack: (msg: unknown) => void };
    const originalMsg = context.getMessage();

    try {
      const result = await this.updateSystemConfigUseCase.execute(payload.key, payload.value);
      channel.ack(originalMsg);
      return result;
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
