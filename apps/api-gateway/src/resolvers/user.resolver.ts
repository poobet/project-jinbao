import { Resolver, Mutation, Args, Field, InputType, ObjectType } from '@nestjs/graphql';
import { Inject, UseFilters } from '@nestjs/common';
import { ClientProxy } from '@nestjs/microservices';
import { PinoLogger } from 'nestjs-pino';
import { firstValueFrom, timeout, catchError, throwError } from 'rxjs';
import { v4 as uuidv4 } from 'uuid';
import { UserPatterns } from '@project-jinbao/types';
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
export class CreateUserInput {
  @Field()
  username!: string;

  @Field()
  email!: string;

  @Field()
  password!: string;

  @Field()
  firstName!: string;

  @Field()
  lastName!: string;

  @Field()
  roleId!: string;
}

@InputType()
export class ApproveUserInput {
  @Field()
  userId!: string;

  @Field({ nullable: true })
  roleId?: string;
}

// --- Output Types ---

@ObjectType()
export class UserActionResponse {
  @Field()
  id!: string;

  @Field()
  username!: string;

  @Field()
  email!: string;

  @Field()
  status!: string;
}

@ObjectType()
export class SuccessResponse {
  @Field()
  success!: boolean;
}

@UseFilters(RmqExceptionFilter, ServiceErrorFilter)
@Resolver()
export class UserResolver {
  constructor(
    @Inject(AUTH_SERVICE)
    private readonly authClient: ClientProxy,
    private readonly rmqHeader: RmqHeaderService,
    private readonly logger: PinoLogger,
  ) {}

  @Roles('ADMIN')
  @Mutation(() => UserActionResponse)
  async createUser(
    @Args('input') input: CreateUserInput,
    @CurrentUser() user: AuthUser,
  ): Promise<UserActionResponse> {
    const correlationId = uuidv4();
    this.logger.info({ correlationId }, 'Dispatching user.create to RabbitMQ');

    const record = this.rmqHeader.buildAuthenticated(
      {
        username: input.username,
        email: input.email,
        password: input.password,
        firstName: input.firstName,
        lastName: input.lastName,
        roleId: input.roleId,
      },
      correlationId,
      user,
    );

    const response = await firstValueFrom(
      this.authClient
        .send<UserActionResponse | { error: unknown }>(UserPatterns.CREATE, record)
        .pipe(
          timeout(5000),
          catchError((err: unknown) => throwError(() => err)),
        ),
    );

    if ('error' in response && isStandardizedError(response.error)) {
      throw response.error;
    }

    return response as UserActionResponse;
  }

  @Roles('ADMIN')
  @Mutation(() => UserActionResponse)
  async approveUser(
    @Args('input') input: ApproveUserInput,
    @CurrentUser() user: AuthUser,
  ): Promise<UserActionResponse> {
    const correlationId = uuidv4();
    this.logger.info({ correlationId }, 'Dispatching user.approve to RabbitMQ');

    const record = this.rmqHeader.buildAuthenticated(
      { userId: input.userId, roleId: input.roleId },
      correlationId,
      user,
    );

    const response = await firstValueFrom(
      this.authClient
        .send<UserActionResponse | { error: unknown }>(UserPatterns.APPROVE, record)
        .pipe(
          timeout(5000),
          catchError((err: unknown) => throwError(() => err)),
        ),
    );

    if ('error' in response && isStandardizedError(response.error)) {
      throw response.error;
    }

    return response as UserActionResponse;
  }

  @Roles('ADMIN')
  @Mutation(() => SuccessResponse)
  async rejectUser(
    @Args('userId') userId: string,
    @CurrentUser() user: AuthUser,
  ): Promise<SuccessResponse> {
    const correlationId = uuidv4();
    this.logger.info({ correlationId }, 'Dispatching user.reject to RabbitMQ');

    const record = this.rmqHeader.buildAuthenticated({ userId }, correlationId, user);

    const response = await firstValueFrom(
      this.authClient.send<SuccessResponse | { error: unknown }>(UserPatterns.REJECT, record).pipe(
        timeout(5000),
        catchError((err: unknown) => throwError(() => err)),
      ),
    );

    if ('error' in response && isStandardizedError(response.error)) {
      throw response.error;
    }

    return response as SuccessResponse;
  }

  @Roles('ADMIN')
  @Mutation(() => UserActionResponse)
  async deactivateUser(
    @Args('userId') userId: string,
    @CurrentUser() user: AuthUser,
  ): Promise<UserActionResponse> {
    const correlationId = uuidv4();
    this.logger.info({ correlationId }, 'Dispatching user.deactivate to RabbitMQ');

    const record = this.rmqHeader.buildAuthenticated({ userId }, correlationId, user);

    const response = await firstValueFrom(
      this.authClient
        .send<UserActionResponse | { error: unknown }>(UserPatterns.DEACTIVATE, record)
        .pipe(
          timeout(5000),
          catchError((err: unknown) => throwError(() => err)),
        ),
    );

    if ('error' in response && isStandardizedError(response.error)) {
      throw response.error;
    }

    return response as UserActionResponse;
  }
}
