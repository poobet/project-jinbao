import { Injectable } from '@nestjs/common';
import { PassportStrategy } from '@nestjs/passport';
import { ExtractJwt, Strategy } from 'passport-jwt';

interface JwtPayload {
  sub: string;
  email: string;
  role: string;
  passwordExpired: boolean;
  iat?: number;
  exp?: number;
}

export interface AuthUser {
  userId: string;
  email: string;
  role: string;
  passwordExpired: boolean;
}

/**
 * JWT Passport strategy.
 * Extracts JWT from Authorization Bearer header.
 * JWT is NEVER forwarded to microservices — only userId/role from the validated payload is passed.
 */
@Injectable()
export class JwtStrategy extends PassportStrategy(Strategy) {
  constructor() {
    super({
      jwtFromRequest: ExtractJwt.fromAuthHeaderAsBearerToken(),
      ignoreExpiration: false,
      secretOrKey: process.env['JWT_SECRET'] ?? 'fallback_secret_change_in_prod',
    });
  }

  validate(payload: JwtPayload): AuthUser {
    return {
      userId: payload.sub,
      email: payload.email,
      role: payload.role ?? 'USER',
      passwordExpired: payload.passwordExpired ?? false,
    };
  }
}
