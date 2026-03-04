import type { SystemConfig } from '../entities/system-config.entity';

/**
 * SystemConfigRepository interface — defines the persistence contract for SystemConfig domain.
 * CRITICAL: Zero Prisma/database imports here. Infrastructure layer implements this.
 */
export interface ISystemConfigRepository {
  findByKey(key: string): Promise<SystemConfig | null>;
  upsert(key: string, value: string): Promise<SystemConfig>;
}

/**
 * DI injection token for the system config repository.
 */
export const SYSTEM_CONFIG_REPOSITORY = Symbol('ISystemConfigRepository');
