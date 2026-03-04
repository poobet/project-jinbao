import {
  Injectable,
  CanActivate,
  ExecutionContext,
  ForbiddenException,
  SetMetadata,
} from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import { GqlExecutionContext } from '@nestjs/graphql';
import type { AuthUser } from './jwt.strategy';

export const ALLOW_EXPIRED_PASSWORD_KEY = 'allowExpiredPassword';

/**
 * Decorator to allow a resolver to be called even when the user's password is expired.
 * Usage: @AllowExpiredPassword()
 */
export const AllowExpiredPassword = () => SetMetadata(ALLOW_EXPIRED_PASSWORD_KEY, true);

/**
 * PasswordExpiredGuard — blocks all operations when the user's JWT indicates
 * passwordExpired: true, EXCEPT resolvers decorated with @AllowExpiredPassword().
 *
 * Guard ordering: JwtAuthGuard → RolesGuard → PasswordExpiredGuard
 * Public resolvers bypass JwtAuthGuard, so no user → no claim → passes through.
 */
@Injectable()
export class PasswordExpiredGuard implements CanActivate {
  constructor(private readonly reflector: Reflector) {}

  canActivate(context: ExecutionContext): boolean {
    const allowExpired = this.reflector.getAllAndOverride<boolean>(ALLOW_EXPIRED_PASSWORD_KEY, [
      context.getHandler(),
      context.getClass(),
    ]);

    if (allowExpired) {
      return true;
    }

    const ctx = GqlExecutionContext.create(context);
    const user = ctx.getContext<{ req: { user?: AuthUser } }>().req.user;

    // No user (public resolver) — pass through
    if (!user) {
      return true;
    }

    if (user.passwordExpired) {
      throw new ForbiddenException({
        code: 'PASSWORD_CHANGE_REQUIRED',
        message: 'Your password has expired. Please change your password before continuing.',
      });
    }

    return true;
  }
}
