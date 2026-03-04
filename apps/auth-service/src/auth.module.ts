import { Module } from '@nestjs/common';
import { ConfigModule, ConfigService } from '@nestjs/config';
import { APP_INTERCEPTOR } from '@nestjs/core';
import { JwtModule } from '@nestjs/jwt';
import { LoggerModule } from './common/logger/logger.module';
import { AuthController } from './presentation/controllers/auth.controller';
import { ConfigController } from './presentation/controllers/config.controller';
import { UserController } from './presentation/controllers/user.controller';
import { RoleController } from './presentation/controllers/role.controller';
import { RegisterUserUseCase } from './application/use-cases/register-user.use-case';
import { LoginUseCase } from './application/use-cases/login.use-case';
import { RefreshTokenUseCase } from './application/use-cases/refresh-token.use-case';
import { ChangePasswordUseCase } from './application/use-cases/change-password.use-case';
import { GetSystemConfigUseCase } from './application/use-cases/get-system-config.use-case';
import { UpdateSystemConfigUseCase } from './application/use-cases/update-system-config.use-case';
import { CreateUserUseCase } from './application/use-cases/create-user.use-case';
import { ApproveUserUseCase } from './application/use-cases/approve-user.use-case';
import { RejectUserUseCase } from './application/use-cases/reject-user.use-case';
import { DeactivateUserUseCase } from './application/use-cases/deactivate-user.use-case';
import { CreateRoleUseCase } from './application/use-cases/create-role.use-case';
import { AssignRoleUseCase } from './application/use-cases/assign-role.use-case';
import { DeleteRoleUseCase } from './application/use-cases/delete-role.use-case';
import { LogoutUseCase } from './application/use-cases/logout.use-case';
import { PrismaUserRepository } from './infrastructure/repositories/prisma-user.repository';
import { PrismaRoleRepository } from './infrastructure/repositories/prisma-role.repository';
import { PrismaRefreshTokenRepository } from './infrastructure/repositories/prisma-refresh-token.repository';
import { PrismaSystemConfigRepository } from './infrastructure/repositories/prisma-system-config.repository';
import { PrismaRejectedUserAuditRepository } from './infrastructure/repositories/prisma-rejected-user-audit.repository';
import { USER_REPOSITORY } from './domain/repositories/user-repository.interface';
import { ROLE_REPOSITORY } from './domain/repositories/role-repository.interface';
import { REFRESH_TOKEN_REPOSITORY } from './domain/repositories/refresh-token-repository.interface';
import { SYSTEM_CONFIG_REPOSITORY } from './domain/repositories/system-config-repository.interface';
import { REJECTED_USER_AUDIT_REPOSITORY } from './domain/repositories/rejected-user-audit-repository.interface';
import { CorrelationInterceptor } from './presentation/interceptors/correlation.interceptor';

@Module({
  imports: [
    LoggerModule,
    ConfigModule.forRoot(),
    JwtModule.registerAsync({
      imports: [ConfigModule],
      inject: [ConfigService],
      useFactory: (configService: ConfigService) => ({
        secret: configService.get<string>('JWT_SECRET', 'fallback_secret_change_in_prod'),
        signOptions: {
          // eslint-disable-next-line @typescript-eslint/no-unsafe-assignment, @typescript-eslint/no-explicit-any
          expiresIn: configService.get<string>('JWT_EXPIRATION', '30m') as any,
        },
      }),
    }),
  ],
  controllers: [AuthController, ConfigController, UserController, RoleController],
  providers: [
    RegisterUserUseCase,
    LoginUseCase,
    RefreshTokenUseCase,
    ChangePasswordUseCase,
    GetSystemConfigUseCase,
    UpdateSystemConfigUseCase,
    CreateUserUseCase,
    ApproveUserUseCase,
    RejectUserUseCase,
    DeactivateUserUseCase,
    CreateRoleUseCase,
    AssignRoleUseCase,
    DeleteRoleUseCase,
    LogoutUseCase,
    {
      provide: USER_REPOSITORY,
      useClass: PrismaUserRepository,
    },
    {
      provide: ROLE_REPOSITORY,
      useClass: PrismaRoleRepository,
    },
    {
      provide: REFRESH_TOKEN_REPOSITORY,
      useClass: PrismaRefreshTokenRepository,
    },
    {
      provide: SYSTEM_CONFIG_REPOSITORY,
      useClass: PrismaSystemConfigRepository,
    },
    {
      provide: REJECTED_USER_AUDIT_REPOSITORY,
      useClass: PrismaRejectedUserAuditRepository,
    },
    {
      provide: APP_INTERCEPTOR,
      useClass: CorrelationInterceptor,
    },
  ],
})
export class AuthModule {}
