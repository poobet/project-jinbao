import { RmqContext } from '@nestjs/microservices';
import type { PinoLogger } from 'nestjs-pino';
import { AuthPatterns } from '@project-jinbao/types';
import { AuthController } from '../auth.controller';
import type { RegisterUserUseCase } from '../../../application/use-cases/register-user.use-case';
import type { LoginUseCase } from '../../../application/use-cases/login.use-case';
import type { RefreshTokenUseCase } from '../../../application/use-cases/refresh-token.use-case';
import type { ChangePasswordUseCase } from '../../../application/use-cases/change-password.use-case';
import type { LogoutUseCase } from '../../../application/use-cases/logout.use-case';

// Helper: create a mock RmqContext with configurable headers
function createMockRmqContext(headers: Record<string, string> = {}): RmqContext {
  const message = {
    content: Buffer.from('{}'),
    fields: {},
    properties: { headers },
  };
  const channel = { ack: jest.fn() };
  return new RmqContext([message, channel, AuthPatterns.LOGIN]);
}

describe('AuthController — context header extraction', () => {
  let controller: AuthController;
  let mockLoginUseCase: jest.Mocked<LoginUseCase>;
  let mockRegisterUseCase: jest.Mocked<RegisterUserUseCase>;
  let mockRefreshTokenUseCase: jest.Mocked<RefreshTokenUseCase>;
  let mockChangePasswordUseCase: jest.Mocked<ChangePasswordUseCase>;
  let mockLogoutUseCase: jest.Mocked<LogoutUseCase>;
  let mockLogger: jest.Mocked<PinoLogger>;

  beforeEach(() => {
    mockLoginUseCase = { execute: jest.fn().mockResolvedValue({ accessToken: 'tok', refreshToken: 'ref', passwordExpired: false }) } as unknown as jest.Mocked<LoginUseCase>;
    mockRegisterUseCase = { execute: jest.fn().mockResolvedValue({ success: true, message: 'ok', requiresApproval: false }) } as unknown as jest.Mocked<RegisterUserUseCase>;
    mockRefreshTokenUseCase = { execute: jest.fn().mockResolvedValue({ accessToken: 'new-tok', refreshToken: 'new-ref' }) } as unknown as jest.Mocked<RefreshTokenUseCase>;
    mockChangePasswordUseCase = { execute: jest.fn().mockResolvedValue({ success: true }) } as unknown as jest.Mocked<ChangePasswordUseCase>;
    mockLogoutUseCase = { execute: jest.fn().mockResolvedValue({ success: true, revokedCount: 1 }) } as unknown as jest.Mocked<LogoutUseCase>;
    mockLogger = { info: jest.fn(), error: jest.fn(), warn: jest.fn() } as unknown as jest.Mocked<PinoLogger>;

    controller = new AuthController(
      mockRegisterUseCase,
      mockLoginUseCase,
      mockRefreshTokenUseCase,
      mockChangePasswordUseCase,
      mockLogoutUseCase,
      mockLogger,
    );
  });

  it('should extract correlationId from RMQ message headers for login', async () => {
    const ctx = createMockRmqContext({ correlationId: 'corr-login-001' });

    await controller.login({ email: 'a@b.com', password: 'pass' }, ctx);

    expect(mockLogger.info).toHaveBeenCalledWith(
      { correlationId: 'corr-login-001' },
      'Processing auth.login',
    );
  });

  it('should extract userId and correlationId from RMQ headers for logout', async () => {
    const ctx = createMockRmqContext({
      correlationId: 'corr-logout-001',
      userId: 'user-uuid-42',
      role: 'USER',
    });

    await controller.logout({ token: 'refresh-token-value' }, ctx);

    expect(mockLogoutUseCase.execute).toHaveBeenCalledWith({
      userId: 'user-uuid-42',
      token: 'refresh-token-value',
    });
    expect(mockLogger.info).toHaveBeenCalledWith(
      { correlationId: 'corr-logout-001' },
      'Processing auth.logout',
    );
  });

  it('should extract userId and correlationId for changePassword', async () => {
    const ctx = createMockRmqContext({
      correlationId: 'corr-pwd-001',
      userId: 'user-pwd-99',
      role: 'USER',
    });

    await controller.changePassword(
      { currentPassword: 'old', newPassword: 'NewStr0ng!' },
      ctx,
    );

    expect(mockChangePasswordUseCase.execute).toHaveBeenCalledWith({
      userId: 'user-pwd-99',
      currentPassword: 'old',
      newPassword: 'NewStr0ng!',
    });
  });

  it('should default correlationId to "unknown" when header is missing', async () => {
    const ctx = createMockRmqContext({}); // no headers

    await controller.login({ email: 'a@b.com', password: 'pass' }, ctx);

    expect(mockLogger.info).toHaveBeenCalledWith(
      { correlationId: 'unknown' },
      'Processing auth.login',
    );
  });

  it('should default userId to empty string for logout when header is missing', async () => {
    const ctx = createMockRmqContext({ correlationId: 'corr-no-user' });

    await controller.logout({}, ctx);

    expect(mockLogoutUseCase.execute).toHaveBeenCalledWith({
      userId: '',
      token: undefined,
    });
  });

  it('should acknowledge RMQ message after successful processing', async () => {
    const ctx = createMockRmqContext({ correlationId: 'corr-ack' });
    const channel = ctx.getChannelRef() as { ack: jest.Mock };

    await controller.login({ email: 'a@b.com', password: 'pass' }, ctx);

    expect(channel.ack).toHaveBeenCalledTimes(1);
  });

  it('should acknowledge RMQ message even on error', async () => {
    mockLoginUseCase.execute.mockRejectedValueOnce({
      code: 'INVALID_CREDENTIALS',
      message: 'Wrong password',
    });
    const ctx = createMockRmqContext({ correlationId: 'corr-err' });
    const channel = ctx.getChannelRef() as { ack: jest.Mock };

    await controller.login({ email: 'a@b.com', password: 'wrong' }, ctx);

    expect(channel.ack).toHaveBeenCalledTimes(1);
  });
});
