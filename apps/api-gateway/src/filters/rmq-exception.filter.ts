import { Catch, type ArgumentsHost, HttpException, HttpStatus } from '@nestjs/common';
import { GqlExceptionFilter } from '@nestjs/graphql';
import { GraphQLError } from 'graphql';

/**
 * Fail-fast 503 filter for RabbitMQ broker unavailability.
 * When the broker is down, we reject immediately with a 503-equivalent GraphQL error.
 * (Decision: research.md D-004 — fail-fast, never queue-or-wait)
 */
@Catch(Error)
export class RmqExceptionFilter implements GqlExceptionFilter {
  catch(exception: unknown, _host: ArgumentsHost): GraphQLError {
    const isBrokerError =
      exception instanceof Error &&
      (exception.message.includes('ECONNREFUSED') ||
        exception.message.includes('Connection refused') ||
        exception.message.includes('Timeout') ||
        exception.constructor.name === 'TimeoutError');

    if (isBrokerError) {
      throw new HttpException(
        {
          code: 'BROKER_UNAVAILABLE',
          message: 'Message broker is temporarily unavailable. Please try again shortly.',
        },
        HttpStatus.SERVICE_UNAVAILABLE,
      );
    }

    // Re-throw other errors for downstream handlers
    throw exception as Error;
  }
}
