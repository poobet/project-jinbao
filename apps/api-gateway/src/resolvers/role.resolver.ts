import { Resolver, Mutation, Args, Field, InputType, ObjectType } from '@nestjs/graphql';
import { Inject, UseFilters } from '@nestjs/common';
import { ClientProxy } from '@nestjs/microservices';
import { PinoLogger } from 'nestjs-pino';
import { firstValueFrom, timeout, catchError, throwError } from 'rxjs';
import { v4 as uuidv4 } from 'uuid';
import { RolePatterns } from '@project-jinbao/types';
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
export class CreateRoleInput {
  @Field()
  name!: string;

  @Field({ nullable: true })
  description?: string;
}

// --- Output Types ---

@ObjectType()
export class RoleResponse {
  @Field()
  id!: string;

  @Field()
  name!: string;

  @Field({ nullable: true })
  description?: string;

  @Field()
  isSystem!: boolean;
}

@ObjectType()
export class RoleDeleteResponse {
  @Field()
  success!: boolean;
}

@UseFilters(RmqExceptionFilter, ServiceErrorFilter)
@Resolver()
export class RoleResolver {
  constructor(
    @Inject(AUTH_SERVICE)
    private readonly authClient: ClientProxy,
    private readonly rmqHeader: RmqHeaderService,
    private readonly logger: PinoLogger,
  ) {}

  @Roles('ADMIN')
  @Mutation(() => RoleResponse)
  async createRole(
    @Args('input') input: CreateRoleInput,
    @CurrentUser() user: AuthUser,
  ): Promise<RoleResponse> {
    const correlationId = uuidv4();
    this.logger.info({ correlationId }, 'Dispatching role.create to RabbitMQ');

    const record = this.rmqHeader.buildAuthenticated(
      { name: input.name, description: input.description },
      correlationId,
      user,
    );

    const response = await firstValueFrom(
      this.authClient.send<RoleResponse | { error: unknown }>(RolePatterns.CREATE, record).pipe(
        timeout(5000),
        catchError((err: unknown) => throwError(() => err)),
      ),
    );

    if ('error' in response && isStandardizedError(response.error)) {
      throw response.error;
    }

    return response as RoleResponse;
  }

  @Roles('ADMIN')
  @Mutation(() => RoleDeleteResponse)
  async deleteRole(
    @Args('roleId') roleId: string,
    @CurrentUser() user: AuthUser,
  ): Promise<RoleDeleteResponse> {
    const correlationId = uuidv4();
    this.logger.info({ correlationId }, 'Dispatching role.delete to RabbitMQ');

    const record = this.rmqHeader.buildAuthenticated({ roleId }, correlationId, user);

    const response = await firstValueFrom(
      this.authClient
        .send<RoleDeleteResponse | { error: unknown }>(RolePatterns.DELETE, record)
        .pipe(
          timeout(5000),
          catchError((err: unknown) => throwError(() => err)),
        ),
    );

    if ('error' in response && isStandardizedError(response.error)) {
      throw response.error;
    }

    return response as RoleDeleteResponse;
  }
}
