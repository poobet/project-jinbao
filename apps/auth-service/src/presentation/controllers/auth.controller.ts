import { Controller } from '@nestjs/common';
import { MessagePattern, Payload, Ctx, RmqContext } from '@nestjs/microservices';
import { PinoLogger } from 'nestjs-pino';
import { AuthPatterns } from '@project-jinbao/types';
import type { StandardizedError } from '@project-jinbao/types';
import { isStandardizedError } from '@project-jinbao/types';
import { RegisterUserUseCase } from '../../application/use-cases/register-user.use-case';
import { LoginUseCase } from '../../application/use-cases/login.use-case';
import { RefreshTokenUseCase } from '../../application/use-cases/refresh-token.use-case';
import { ChangePasswordUseCase } from '../../application/use-cases/change-password.use-case';
import { LogoutUseCase } from '../../application/use-cases/logout.use-case';

interface AuthMessageHeaders {
  correlationId?: string;
  userId?: string;
  role?: string;
}

interface RmqMessageProperties {
  headers?: AuthMessageHeaders;
}

@Controller()
export class AuthController {
  constructor(
    private readonly registerUserUseCase: RegisterUserUseCase,
    private readonly loginUseCase: LoginUseCase,
    private readonly refreshTokenUseCase: RefreshTokenUseCase,
    private readonly changePasswordUseCase: ChangePasswordUseCase,
    private readonly logoutUseCase: LogoutUseCase,
    private readonly logger: PinoLogger,
  ) {}

  @MessagePattern(AuthPatterns.REGISTER)
  async register(
    @Payload()
    payload: {
      username: string;
      email: string;
      password: string;
      firstName: string;
      lastName: string;
    },
    @Ctx() context: RmqContext,
  ): Promise<unknown> {
    const headers = this.extractHeaders(context);
    this.logger.info({ correlationId: headers.correlationId }, 'Processing auth.register');

    const channel = context.getChannelRef() as { ack: (msg: unknown) => void };
    const originalMsg = context.getMessage();

    try {
      const result = await this.registerUserUseCase.execute({
        username: payload.username,
        email: payload.email,
        password: payload.password,
        firstName: payload.firstName,
        lastName: payload.lastName,
      });
      channel.ack(originalMsg);
      return result;
    } catch (err: unknown) {
      channel.ack(originalMsg);
      return this.handleError(err);
    }
  }

  @MessagePattern(AuthPatterns.LOGIN)
  async login(
    @Payload() payload: { email: string; password: string },
    @Ctx() context: RmqContext,
  ): Promise<unknown> {
    const headers = this.extractHeaders(context);
    this.logger.info({ correlationId: headers.correlationId }, 'Processing auth.login');

    const channel = context.getChannelRef() as { ack: (msg: unknown) => void };
    const originalMsg = context.getMessage();

    try {
      const result = await this.loginUseCase.execute({
        email: payload.email,
        password: payload.password,
      });
      channel.ack(originalMsg);
      return result;
    } catch (err: unknown) {
      channel.ack(originalMsg);
      return this.handleError(err);
    }
  }

  @MessagePattern(AuthPatterns.REFRESH_TOKEN)
  async refreshToken(
    @Payload() payload: { token: string },
    @Ctx() context: RmqContext,
  ): Promise<unknown> {
    const headers = this.extractHeaders(context);
    this.logger.info({ correlationId: headers.correlationId }, 'Processing auth.refresh-token');

    const channel = context.getChannelRef() as { ack: (msg: unknown) => void };
    const originalMsg = context.getMessage();

    try {
      const result = await this.refreshTokenUseCase.execute({
        token: payload.token,
      });
      channel.ack(originalMsg);
      return result;
    } catch (err: unknown) {
      channel.ack(originalMsg);
      return this.handleError(err);
    }
  }

  @MessagePattern(AuthPatterns.CHANGE_PASSWORD)
  async changePassword(
    @Payload() payload: { currentPassword: string; newPassword: string },
    @Ctx() context: RmqContext,
  ): Promise<unknown> {
    const headers = this.extractHeaders(context);
    this.logger.info({ correlationId: headers.correlationId }, 'Processing auth.change-password');

    const channel = context.getChannelRef() as { ack: (msg: unknown) => void };
    const originalMsg = context.getMessage();

    try {
      const result = await this.changePasswordUseCase.execute({
        userId: headers.userId ?? '',
        currentPassword: payload.currentPassword,
        newPassword: payload.newPassword,
      });
      channel.ack(originalMsg);
      return result;
    } catch (err: unknown) {
      channel.ack(originalMsg);
      return this.handleError(err);
    }
  }

  @MessagePattern(AuthPatterns.LOGOUT)
  async logout(
    @Payload() payload: { token?: string },
    @Ctx() context: RmqContext,
  ): Promise<unknown> {
    const headers = this.extractHeaders(context);
    this.logger.info({ correlationId: headers.correlationId }, 'Processing auth.logout');

    const channel = context.getChannelRef() as { ack: (msg: unknown) => void };
    const originalMsg = context.getMessage();

    try {
      const result = await this.logoutUseCase.execute({
        userId: headers.userId ?? '',
        token: payload.token,
      });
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
