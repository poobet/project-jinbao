import { Controller } from '@nestjs/common';
import { MessagePattern, Payload, Ctx, RmqContext } from '@nestjs/microservices';
import { PinoLogger } from 'nestjs-pino';
import { InventoryPatterns } from '@project-jinbao/types';
import type { RequestContext } from '@project-jinbao/types';
import { isStandardizedError } from '@project-jinbao/types';
import { GetStockUseCase } from '../../application/use-cases/get-stock.use-case';

interface InventoryMessageHeaders {
  correlationId?: string;
  userId?: string;
}

interface RmqMessageProperties {
  headers?: InventoryMessageHeaders;
}

@Controller()
export class InventoryController {
  constructor(
    private readonly getStockUseCase: GetStockUseCase,
    private readonly logger: PinoLogger,
  ) {}

  @MessagePattern(InventoryPatterns.GET_ITEMS)
  async getItems(_payload: unknown, @Ctx() context: RmqContext): Promise<unknown> {
    const msg = context.getMessage();
    const props = msg.properties as RmqMessageProperties;
    const headers = props.headers ?? {};
    const ctx: RequestContext = {
      correlationId: headers.correlationId ?? 'unknown',
      userId: headers.userId,
      requestedAt: new Date().toISOString(),
    };

    this.logger.info({ correlationId: ctx.correlationId }, 'Processing inventory.get_items');

    const channel = context.getChannelRef() as { ack: (msg: unknown) => void };
    const originalMsg = context.getMessage();

    try {
      const items = await this.getStockUseCase.execute();
      channel.ack(originalMsg);
      return { items };
    } catch (err: unknown) {
      channel.ack(originalMsg);
      if (isStandardizedError(err)) {
        return { error: err };
      }
      return { error: { code: 'INTERNAL_ERROR', message: 'Unexpected error' } };
    }
  }

  @MessagePattern(InventoryPatterns.GET_ITEM)
  async getItem(@Payload() payload: { id: string }, @Ctx() context: RmqContext): Promise<unknown> {
    const msg = context.getMessage();
    const props = msg.properties as RmqMessageProperties;
    const headers = props.headers ?? {};
    const ctx: RequestContext = {
      correlationId: headers.correlationId ?? 'unknown',
      userId: headers.userId,
      requestedAt: new Date().toISOString(),
    };

    this.logger.info(
      { correlationId: ctx.correlationId, itemId: payload.id },
      'Processing inventory.get_item',
    );

    const channel = context.getChannelRef() as { ack: (msg: unknown) => void };
    const originalMsg = context.getMessage();

    try {
      const item = await this.getStockUseCase.executeById(payload.id);
      channel.ack(originalMsg);
      return { item };
    } catch (err: unknown) {
      channel.ack(originalMsg);
      if (isStandardizedError(err)) {
        return { error: err };
      }
      return { error: { code: 'INTERNAL_ERROR', message: 'Unexpected error' } };
    }
  }
}
