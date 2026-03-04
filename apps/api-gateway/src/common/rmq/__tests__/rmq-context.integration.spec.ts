import { RmqHeaderService } from '../rmq-header.service';
import type { AuthUser } from '../../../guards/jwt.strategy';

describe('RmqHeaderService — header propagation', () => {
  let service: RmqHeaderService;

  beforeEach(() => {
    service = new RmqHeaderService();
  });

  describe('buildPublic', () => {
    it('should inject correlationId into message headers', () => {
      const payload = { email: 'test@example.com', password: 'Secret1!' };
      const correlationId = 'corr-abc-123';

      const record = service.buildPublic(payload, correlationId);

      expect(record.data).toEqual(payload);
      expect(record.options?.headers).toBeDefined();
      expect(record.options?.headers?.['correlationId']).toBe(correlationId);
    });

    it('should NOT include userId or role for public requests', () => {
      const record = service.buildPublic({ foo: 'bar' }, 'corr-999');

      expect(record.options?.headers?.['userId']).toBeUndefined();
      expect(record.options?.headers?.['role']).toBeUndefined();
    });

    it('should preserve the full payload shape', () => {
      const payload = {
        username: 'alice',
        email: 'alice@example.com',
        password: 'Str0ngP@ss',
        firstName: 'Alice',
        lastName: 'Smith',
      };

      const record = service.buildPublic(payload, 'corr-reg');

      expect(record.data).toEqual(payload);
    });
  });

  describe('buildAuthenticated', () => {
    const mockUser: AuthUser = {
      userId: 'user-uuid-42',
      role: 'ADMIN',
      email: 'admin@example.com',
      passwordExpired: false,
    };

    it('should inject correlationId, userId, and role into message headers', () => {
      const payload = { userId: 'target-user' };
      const correlationId = 'corr-xyz-789';

      const record = service.buildAuthenticated(payload, correlationId, mockUser);

      expect(record.data).toEqual(payload);
      expect(record.options?.headers).toEqual({
        correlationId: 'corr-xyz-789',
        userId: 'user-uuid-42',
        role: 'ADMIN',
      });
    });

    it('should propagate role correctly for non-admin users', () => {
      const regularUser: AuthUser = {
        userId: 'user-uuid-99',
        role: 'USER',
        email: 'regular@example.com',
        passwordExpired: false,
      };

      const record = service.buildAuthenticated({}, 'corr-001', regularUser);

      expect(record.options?.headers?.['role']).toBe('USER');
      expect(record.options?.headers?.['userId']).toBe('user-uuid-99');
    });

    it('should handle users with passwordExpired flag without affecting headers', () => {
      const expiredUser: AuthUser = {
        userId: 'user-expired',
        role: 'USER',
        email: 'expired@example.com',
        passwordExpired: true,
      };

      const record = service.buildAuthenticated(
        { currentPassword: 'old', newPassword: 'new' },
        'corr-pwd',
        expiredUser,
      );

      expect(record.options?.headers?.['userId']).toBe('user-expired');
      expect(record.options?.headers?.['role']).toBe('USER');
      expect(record.options?.headers?.['correlationId']).toBe('corr-pwd');
    });

    it('should carry complex payloads without mutation', () => {
      const payload = {
        userId: 'target',
        reason: 'Policy violation',
        extra: { nested: true },
      };

      const record = service.buildAuthenticated(payload, 'corr-complex', mockUser);

      expect(record.data).toEqual(payload);
      // Ensure headers are separate from payload
      expect(record.options?.headers?.['reason']).toBeUndefined();
    });
  });
});
