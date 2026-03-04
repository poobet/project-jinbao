/**
 * Shared IAM entity types for cross-package use.
 * Used by api-gateway resolvers, web app, and packages/ui components.
 */

// --- Account Status ---

export enum AccountStatus {
  PENDING_APPROVAL = 'PENDING_APPROVAL',
  ACTIVE = 'ACTIVE',
  DEACTIVATED = 'DEACTIVATED',
}

// --- User DTO (client-facing, no sensitive fields) ---

export interface UserDto {
  readonly id: string;
  readonly username: string;
  readonly email: string;
  readonly firstName: string;
  readonly lastName: string;
  readonly status: AccountStatus;
  readonly roleId: string;
  readonly createdAt: string;
}

// --- Role DTO ---

export interface RoleDto {
  readonly id: string;
  readonly name: string;
  readonly description: string | null;
  readonly isSystem: boolean;
  readonly createdAt: string;
}

// --- System Config DTO ---

export interface SystemConfigDto {
  readonly id: string;
  readonly key: string;
  readonly value: string;
  readonly updatedAt: string;
}

// --- Navigation ---

export interface NavItem {
  readonly label: string;
  readonly icon: string;
  readonly href: string;
  readonly active?: boolean;
}
