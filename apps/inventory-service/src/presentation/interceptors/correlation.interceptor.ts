import {
  Injectable,
  Logger,
  type NestInterceptor,
  type ExecutionContext,
  type CallHandler,
} from '@nestjs/common';
import { type Observable } from 'rxjs';
import { RmqContext } from '@nestjs/microservices';

interface RmqMessageHeaders {
  correlationId?: string;
  userId?: string;
}

interface RmqMessageProperties {
  headers?: RmqMessageHeaders;
}

/**
 * CorrelationInterceptor — extracts correlationId from RabbitMQ message headers
 * and attaches it to the execution context for downstream use.
 * Individual controllers log the correlationId explicitly per log call.
 */
@Injectable()
export class CorrelationInterceptor implements NestInterceptor {
  private readonly logger = new Logger(CorrelationInterceptor.name);

  intercept(context: ExecutionContext, next: CallHandler): Observable<unknown> {
    const ctx = context.switchToRpc();
    const rmqContext = ctx.getContext<RmqContext>();

    if (rmqContext && typeof rmqContext.getMessage === 'function') {
      const msg = rmqContext.getMessage();
      const props = msg.properties as RmqMessageProperties;
      const headers: RmqMessageHeaders = props.headers ?? {};
      const correlationId = headers.correlationId ?? 'unknown';
      this.logger.debug(`Processing message with correlationId=${correlationId}`);
    }

    return next.handle();
  }
}
