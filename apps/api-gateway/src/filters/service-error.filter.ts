import { Catch, type ArgumentsHost } from '@nestjs/common';
import { GqlExceptionFilter } from '@nestjs/graphql';
import { GraphQLError } from 'graphql';
import { isStandardizedError } from '@project-jinbao/types';

/**
 * Translates StandardizedError objects thrown by microservices into GraphQL errors.
 * The `code` field is surfaced in the error extensions for client consumption.
 */
@Catch()
export class ServiceErrorFilter implements GqlExceptionFilter {
  catch(exception: unknown, _host: ArgumentsHost): GraphQLError {
    if (isStandardizedError(exception)) {
      throw new GraphQLError(exception.message, {
        extensions: {
          code: exception.code,
          details: exception.details,
        },
      });
    }

    // Re-throw unknown errors — let NestJS default handler deal with them
    throw exception as Error;
  }
}
