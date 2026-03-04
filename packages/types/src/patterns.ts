/**
 * RabbitMQ message pattern constants.
 * Shared between api-gateway (client) and microservices (handlers).
 * Both sides must reference the same value — never hardcode strings.
 */

export const AuthPatterns = {
  LOGIN: 'auth.login',
  REGISTER: 'auth.register',
  REFRESH_TOKEN: 'auth.refresh-token',
  CHANGE_PASSWORD: 'auth.change-password',
  LOGOUT: 'auth.logout',
  VALIDATE_TOKEN: 'auth.validate_token',
  GET_USER: 'auth.get_user',
} as const;

export const UserPatterns = {
  CREATE: 'user.create',
  APPROVE: 'user.approve',
  REJECT: 'user.reject',
  DEACTIVATE: 'user.deactivate',
} as const;

export type UserPattern = (typeof UserPatterns)[keyof typeof UserPatterns];

export const RolePatterns = {
  CREATE: 'role.create',
  ASSIGN: 'role.assign',
  DELETE: 'role.delete',
} as const;

export type RolePattern = (typeof RolePatterns)[keyof typeof RolePatterns];

export const ConfigPatterns = {
  GET: 'config.get',
  UPDATE: 'config.update',
} as const;

export type ConfigPattern = (typeof ConfigPatterns)[keyof typeof ConfigPatterns];

export type AuthPattern = (typeof AuthPatterns)[keyof typeof AuthPatterns];

export const InventoryPatterns = {
  GET_ITEMS: 'inventory.get_items',
  GET_ITEM: 'inventory.get_item',
  CREATE_ITEM: 'inventory.create_item',
  UPDATE_ITEM: 'inventory.update_item',
  DELETE_ITEM: 'inventory.delete_item',
  ADJUST_STOCK: 'inventory.adjust_stock',
} as const;

export type InventoryPattern = (typeof InventoryPatterns)[keyof typeof InventoryPatterns];
