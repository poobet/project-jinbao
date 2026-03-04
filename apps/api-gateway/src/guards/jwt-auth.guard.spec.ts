import type { ExecutionContext } from '@nestjs/common';
import { UnauthorizedException } from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import { JwtAuthGuard } from './jwt-auth.guard';

// Mock passport AuthGuard base class
jest.mock('@nestjs/passport', () => ({
  AuthGuard: () => {
    return class {
      canActivate(_ctx: ExecutionContext): boolean {
        return true;
      }
      handleRequest<T>(err: Error | null, user: T | null): T {
        if (err || !user) throw err ?? new UnauthorizedException();
        return user;
      }
    };
  },
}));

describe('JwtAuthGuard', () => {
  let guard: JwtAuthGuard;

  beforeEach(() => {
    guard = new JwtAuthGuard(new Reflector());
  });

  describe('handleRequest', () => {
    it('should return user when valid JWT is provided', () => {
      const user = { userId: 'uuid-123', email: 'user@example.com' };
      const result = guard.handleRequest(null, user);
      expect(result).toEqual(user);
    });

    it('should throw UnauthorizedException when no user is provided', () => {
      expect(() => guard.handleRequest(null, null)).toThrow(UnauthorizedException);
    });

    it('should throw UnauthorizedException on error', () => {
      const error = new UnauthorizedException('Token expired');
      expect(() => guard.handleRequest(error, null)).toThrow(UnauthorizedException);
    });

    it('should throw the provided error when err is set', () => {
      const customError = new UnauthorizedException('Invalid token');
      expect(() => guard.handleRequest(customError, null)).toThrow(customError);
    });
  });
});
