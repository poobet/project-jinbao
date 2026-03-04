import { Resolver, Mutation, Args, Field, InputType, ObjectType } from '@nestjs/graphql';
import { Inject, UseFilters } from '@nestjs/common';
import { ClientProxy } from '@nestjs/microservices';
import { PinoLogger } from 'nestjs-pino';
import { firstValueFrom, timeout, catchError, throwError } from 'rxjs';
import { v4 as uuidv4 } from 'uuid';
import { AuthPatterns } from '@project-jinbao/types';
import { isStandardizedError } from '@project-jinbao/types';
import { AUTH_SERVICE } from '../common/rmq/rmq-client.module';
import { RmqHeaderService } from '../common/rmq/rmq-header.service';
import { RmqExceptionFilter } from '../filters/rmq-exception.filter';
import { ServiceErrorFilter } from '../filters/service-error.filter';
import { Public } from '../guards/jwt-auth.guard';
import { AllowExpiredPassword } from '../guards/password-expired.guard';
import { CurrentUser } from '../decorators/current-user.decorator';
import type { AuthUser } from '../guards/jwt.strategy';

// --- Input Types ---

@InputType()
export class RegisterInput {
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
}

@InputType()
export class LoginInput {
  @Field()
  email!: string;

  @Field()
  password!: string;
}

@InputType()
export class ChangePasswordInput {
  @Field()
  currentPassword!: string;

  @Field()
  newPassword!: string;
}

// --- Output Types ---

@ObjectType()
export class RegisterResponse {
  @Field()
  success!: boolean;

  @Field()
  message!: string;

  @Field()
  requiresApproval!: boolean;
}

@ObjectType()
export class LoginResponse {
  @Field()
  accessToken!: string;

  @Field()
  refreshToken!: string;

  @Field()
  passwordExpired!: boolean;
}

@ObjectType()
export class RefreshTokenResponse {
  @Field()
  accessToken!: string;

  @Field()
  refreshToken!: string;
}

@ObjectType()
export class ChangePasswordResponse {
  @Field()
  success!: boolean;
}

@ObjectType()
export class LogoutResponse {
  @Field()
  success!: boolean;
}

@UseFilters(RmqExceptionFilter, ServiceErrorFilter)
@Resolver()
export class AuthResolver {
  constructor(
    @Inject(AUTH_SERVICE)
    private readonly authClient: ClientProxy,
    private readonly rmqHeader: RmqHeaderService,
    private readonly logger: PinoLogger,
  ) {}

  @Public()
  @Mutation(() => RegisterResponse)
  async register(@Args('input') input: RegisterInput): Promise<RegisterResponse> {
    const correlationId = uuidv4();
    this.logger.info({ correlationId }, 'Dispatching auth.register to RabbitMQ');

    const record = this.rmqHeader.buildPublic(
      {
        username: input.username,
        email: input.email,
        password: input.password,
        firstName: input.firstName,
        lastName: input.lastName,
      },
      correlationId,
    );

    const response = await firstValueFrom(
      this.authClient
        .send<RegisterResponse | { error: unknown }>(AuthPatterns.REGISTER, record)
        .pipe(
          timeout(5000),
          catchError((err: unknown) => throwError(() => err)),
        ),
    );

    if ('error' in response && isStandardizedError(response.error)) {
      throw response.error;
    }

    return response as RegisterResponse;
  }

  @Public()
  @Mutation(() => LoginResponse)
  async login(@Args('input') input: LoginInput): Promise<LoginResponse> {
    const correlationId = uuidv4();
    this.logger.info({ correlationId }, 'Dispatching auth.login to RabbitMQ');

    const record = this.rmqHeader.buildPublic(
      { email: input.email, password: input.password },
      correlationId,
    );

    const response = await firstValueFrom(
      this.authClient.send<LoginResponse | { error: unknown }>(AuthPatterns.LOGIN, record).pipe(
        timeout(5000),
        catchError((err: unknown) => throwError(() => err)),
      ),
    );

    if ('error' in response && isStandardizedError(response.error)) {
      throw response.error;
    }

    return response as LoginResponse;
  }

  @Public()
  @AllowExpiredPassword()
  @Mutation(() => RefreshTokenResponse)
  async refreshToken(@Args('token') token: string): Promise<RefreshTokenResponse> {
    const correlationId = uuidv4();
    this.logger.info({ correlationId }, 'Dispatching auth.refresh-token to RabbitMQ');

    const record = this.rmqHeader.buildPublic({ token }, correlationId);

    const response = await firstValueFrom(
      this.authClient
        .send<RefreshTokenResponse | { error: unknown }>(AuthPatterns.REFRESH_TOKEN, record)
        .pipe(
          timeout(5000),
          catchError((err: unknown) => throwError(() => err)),
        ),
    );

    if ('error' in response && isStandardizedError(response.error)) {
      throw response.error;
    }

    return response as RefreshTokenResponse;
  }

  @AllowExpiredPassword()
  @Mutation(() => ChangePasswordResponse)
  async changePassword(
    @Args('input') input: ChangePasswordInput,
    @CurrentUser() user: AuthUser,
  ): Promise<ChangePasswordResponse> {
    const correlationId = uuidv4();
    this.logger.info({ correlationId }, 'Dispatching auth.change-password to RabbitMQ');

    const record = this.rmqHeader.buildAuthenticated(
      { currentPassword: input.currentPassword, newPassword: input.newPassword },
      correlationId,
      user,
    );

    const response = await firstValueFrom(
      this.authClient
        .send<ChangePasswordResponse | { error: unknown }>(AuthPatterns.CHANGE_PASSWORD, record)
        .pipe(
          timeout(5000),
          catchError((err: unknown) => throwError(() => err)),
        ),
    );

    if ('error' in response && isStandardizedError(response.error)) {
      throw response.error;
    }

    return response as ChangePasswordResponse;
  }

  @Mutation(() => LogoutResponse)
  async logout(@CurrentUser() user: AuthUser): Promise<LogoutResponse> {
    const correlationId = uuidv4();
    this.logger.info({ correlationId }, 'Dispatching auth.logout to RabbitMQ');

    const record = this.rmqHeader.buildAuthenticated({}, correlationId, user);

    const response = await firstValueFrom(
      this.authClient
        .send<LogoutResponse | { error: unknown }>(AuthPatterns.LOGOUT, record)
        .pipe(
          timeout(5000),
          catchError((err: unknown) => throwError(() => err)),
        ),
    );

    if ('error' in response && isStandardizedError(response.error)) {
      throw response.error;
    }

    return response as LogoutResponse;
  }
}
