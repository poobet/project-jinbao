import { Resolver, Query, Mutation, Args, Field, InputType, ObjectType } from '@nestjs/graphql';
import { Inject, UseFilters } from '@nestjs/common';
import { ClientProxy } from '@nestjs/microservices';
import { PinoLogger } from 'nestjs-pino';
import { firstValueFrom, timeout, catchError, throwError } from 'rxjs';
import { v4 as uuidv4 } from 'uuid';
import { ConfigPatterns } from '@project-jinbao/types';
import { isStandardizedError } from '@project-jinbao/types';
import { AUTH_SERVICE } from '../common/rmq/rmq-client.module';
import { RmqHeaderService } from '../common/rmq/rmq-header.service';
import { RmqExceptionFilter } from '../filters/rmq-exception.filter';
import { ServiceErrorFilter } from '../filters/service-error.filter';
import { Roles } from '../guards/roles.guard';
import { CurrentUser } from '../decorators/current-user.decorator';
import type { AuthUser } from '../guards/jwt.strategy';

// --- Input Types ---

@InputType()
export class UpdateSystemConfigInput {
  @Field()
  key!: string;

  @Field()
  value!: string;
}

// --- Output Types ---

@ObjectType()
export class SystemConfigResponse {
  @Field()
  key!: string;

  @Field()
  value!: string;
}

@UseFilters(RmqExceptionFilter, ServiceErrorFilter)
@Resolver()
export class ConfigResolver {
  constructor(
    @Inject(AUTH_SERVICE)
    private readonly authClient: ClientProxy,
    private readonly rmqHeader: RmqHeaderService,
    private readonly logger: PinoLogger,
  ) {}

  @Roles('ADMIN')
  @Query(() => SystemConfigResponse)
  async systemConfig(
    @Args('key') key: string,
    @CurrentUser() user: AuthUser,
  ): Promise<SystemConfigResponse> {
    const correlationId = uuidv4();
    this.logger.info({ correlationId }, 'Dispatching config.get to RabbitMQ');

    const record = this.rmqHeader.buildAuthenticated({ key }, correlationId, user);

    const response = await firstValueFrom(
      this.authClient
        .send<SystemConfigResponse | { error: unknown }>(ConfigPatterns.GET, record)
        .pipe(
          timeout(5000),
          catchError((err: unknown) => throwError(() => err)),
        ),
    );

    if ('error' in response && isStandardizedError(response.error)) {
      throw response.error;
    }

    return response as SystemConfigResponse;
  }

  @Roles('ADMIN')
  @Mutation(() => SystemConfigResponse)
  async updateSystemConfig(
    @Args('input') input: UpdateSystemConfigInput,
    @CurrentUser() user: AuthUser,
  ): Promise<SystemConfigResponse> {
    const correlationId = uuidv4();
    this.logger.info({ correlationId }, 'Dispatching config.update to RabbitMQ');

    const record = this.rmqHeader.buildAuthenticated(
      { key: input.key, value: input.value },
      correlationId,
      user,
    );

    const response = await firstValueFrom(
      this.authClient
        .send<SystemConfigResponse | { error: unknown }>(ConfigPatterns.UPDATE, record)
        .pipe(
          timeout(5000),
          catchError((err: unknown) => throwError(() => err)),
        ),
    );

    if ('error' in response && isStandardizedError(response.error)) {
      throw response.error;
    }

    return response as SystemConfigResponse;
  }
}
