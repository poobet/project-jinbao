import { Injectable } from '@nestjs/common';
import { RmqRecordBuilder } from '@nestjs/microservices';
import type { AuthUser } from '../../guards/jwt.strategy';

/**
 * Builds RabbitMQ message records with proper headers.
 * Injects correlationId, userId, and role from the authenticated user (JWT claims)
 * into every outbound message.
 */
@Injectable()
export class RmqHeaderService {
  /**
   * Build an RMQ record with headers for public (unauthenticated) requests.
   */
  buildPublic<T>(payload: T, correlationId: string) {
    return new RmqRecordBuilder<T>(payload)
      .setOptions({
        headers: { correlationId },
      })
      .build();
  }

  /**
   * Build an RMQ record with headers for authenticated requests.
   * Injects userId and role from JWT claims.
   */
  buildAuthenticated<T>(payload: T, correlationId: string, user: AuthUser) {
    return new RmqRecordBuilder<T>(payload)
      .setOptions({
        headers: {
          correlationId,
          userId: user.userId,
          role: user.role,
        },
      })
      .build();
  }
}
