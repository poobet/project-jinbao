import { Module, type MiddlewareConsumer, type NestModule } from '@nestjs/common';
import { APP_GUARD } from '@nestjs/core';
import { GraphQLModule } from '@nestjs/graphql';
import { ApolloDriver, type ApolloDriverConfig } from '@nestjs/apollo';
import { PassportModule } from '@nestjs/passport';
import { LoggerModule } from './common/logger/logger.module';
import { RmqClientModule } from './common/rmq/rmq-client.module';
import { RmqHeaderService } from './common/rmq/rmq-header.service';
import { AuthResolver } from './resolvers/auth.resolver';
import { ConfigResolver } from './resolvers/config.resolver';
import { UserResolver } from './resolvers/user.resolver';
import { RoleResolver } from './resolvers/role.resolver';
import { InventoryResolver } from './resolvers/inventory.resolver';
import { JwtStrategy } from './guards/jwt.strategy';
import { JwtAuthGuard } from './guards/jwt-auth.guard';
import { RolesGuard } from './guards/roles.guard';
import { PasswordExpiredGuard } from './guards/password-expired.guard';
import { RmqExceptionFilter } from './filters/rmq-exception.filter';
import { ServiceErrorFilter } from './filters/service-error.filter';
import { CorrelationMiddleware } from './middleware/correlation.middleware';

@Module({
  imports: [
    LoggerModule,
    PassportModule.register({ defaultStrategy: 'jwt' }),
    GraphQLModule.forRoot<ApolloDriverConfig>({
      driver: ApolloDriver,
      autoSchemaFile: true,
      sortSchema: true,
      playground: process.env['NODE_ENV'] !== 'production',
    }),
    RmqClientModule,
  ],
  providers: [
    JwtStrategy,
    RmqHeaderService,
    AuthResolver,
    ConfigResolver,
    UserResolver,
    RoleResolver,
    InventoryResolver,
    RmqExceptionFilter,
    ServiceErrorFilter,
    CorrelationMiddleware,
    // Global guards — execution order: JwtAuthGuard → RolesGuard → PasswordExpiredGuard
    {
      provide: APP_GUARD,
      useClass: JwtAuthGuard,
    },
    {
      provide: APP_GUARD,
      useClass: RolesGuard,
    },
    {
      provide: APP_GUARD,
      useClass: PasswordExpiredGuard,
    },
  ],
})
export class AppModule implements NestModule {
  configure(consumer: MiddlewareConsumer): void {
    consumer.apply(CorrelationMiddleware).forRoutes('*');
  }
}
