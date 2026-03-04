# Contract: Internal RabbitMQ Message Interface — IAM Patterns

## Purpose

Define the asynchronous request/response contracts between the API Gateway and `auth-service` for all Identity & Access Management operations. All patterns use NestJS `@MessagePattern` on the service side and `ClientProxy.send()` on the gateway side. Extends the base broker contract from `specs/001-init-architecture-spec/contracts/internal-rmq-contract.md`.

## Transport

- **Protocol**: RabbitMQ (AMQP)
- **Pattern**: Request/Response (`send` + `@MessagePattern`)
- **Serialization**: JSON

---

## Message Envelope (All Patterns)

### Headers (injected by Gateway)

| Header          | Type   | Required           | Source                         |
| --------------- | ------ | ------------------ | ------------------------------ |
| `correlationId` | string | Always             | Gateway correlation middleware |
| `userId`        | string | Authenticated only | JWT `sub` claim                |
| `role`          | string | Authenticated only | JWT `role` claim               |

### Error Response Shape (All Patterns)

```typescript
interface ServiceError {
  code: string; // stable machine-readable error code
  message: string; // client-safe human-readable message
}
```

---

## Auth Patterns (Public — No userId/role in Headers)

### `auth.register`

**Payload**:

```typescript
{
  username: string;
  email: string;
  password: string; // plaintext — hashed by auth-service
  firstName: string;
  lastName: string;
}
```

**Success Response**:

```typescript
{
  success: true;
  message: string;
  requiresApproval: boolean;
}
```

**Error Codes**: `USER_ALREADY_EXISTS`, `WEAK_PASSWORD`

---

### `auth.login`

**Payload**:

```typescript
{
  email: string;
  password: string; // plaintext — compared by auth-service via bcrypt
}
```

**Success Response**:

```typescript
{
  accessToken: string; // signed JWT (15-30 min TTL)
  refreshToken: string; // opaque token (7-day TTL)
  passwordExpired: boolean;
}
```

**Error Codes**: `INVALID_CREDENTIALS`, `ACCOUNT_PENDING_APPROVAL`, `ACCOUNT_DISABLED`

---

### `auth.refresh-token`

**Payload**:

```typescript
{
  token: string; // raw refresh token
}
```

**Success Response**:

```typescript
{
  accessToken: string;
  refreshToken: string;
}
```

**Error Codes**: `INVALID_REFRESH_TOKEN`, `REFRESH_TOKEN_EXPIRED`, `REFRESH_TOKEN_REVOKED`, `ACCOUNT_DISABLED`

---

## Auth Patterns (Authenticated — userId/role in Headers)

### `auth.logout`

**Headers**: `correlationId`, `userId`, `role`

**Payload**:

```typescript
{
  token?: string; // optional raw refresh token extracted by gateway from cookie
}
```

**Success Response**:

```typescript
{
  success: true;
}
```

**Error Codes**: `UNAUTHENTICATED`

**Side Effects**: Revokes current-session refresh token/family for caller.

---

### `auth.change-password`

**Headers**: `correlationId`, `userId`, `role`

**Payload**:

```typescript
{
  currentPassword: string;
  newPassword: string;
}
```

**Success Response**:

```typescript
{
  success: true;
}
```

**Error Codes**: `INVALID_CREDENTIALS`, `WEAK_PASSWORD`

**Side Effects**: Revokes all refresh tokens for the user. Updates `passwordChangedAt`.

---

## User Management Patterns (Admin-Only — userId/role in Headers)

### `user.create`

**Headers**: `correlationId`, `userId` (admin), `role` (`ADMIN`)

**Payload**:

```typescript
{
  username: string;
  email: string;
  password: string;
  firstName: string;
  lastName: string;
  roleId: string;
}
```

**Success Response**: Full `User` object (without `passwordHash`).

**Error Codes**: `USER_ALREADY_EXISTS`, `WEAK_PASSWORD`, `NOT_FOUND` (role)

---

### `user.approve`

**Headers**: `correlationId`, `userId` (admin), `role` (`ADMIN`)

**Payload**:

```typescript
{
  userId: string;
  roleId?: string;   // optional role override
}
```

**Success Response**: Updated `User` object.

**Error Codes**: `NOT_FOUND`, `INVALID_STATUS` (not PENDING_APPROVAL)

---

### `user.reject`

**Headers**: `correlationId`, `userId` (admin), `role` (`ADMIN`)

**Payload**:

```typescript
{
  userId: string;
}
```

**Success Response**: `{ success: true }`

**Side Effects**: Pending-account PII is hard-deleted and an anonymized rejection audit record is created.

**Error Codes**: `NOT_FOUND`, `INVALID_STATUS` (not PENDING_APPROVAL)

---

### `user.deactivate`

**Headers**: `correlationId`, `userId` (admin), `role` (`ADMIN`)

**Payload**:

```typescript
{
  userId: string;
}
```

**Success Response**: Updated `User` object.

**Side Effects**: Revokes all refresh tokens for the target user.

**Error Codes**: `NOT_FOUND`

---

## Role Management Patterns (Admin-Only)

### `role.create`

**Headers**: `correlationId`, `userId` (admin), `role` (`ADMIN`)

**Payload**:

```typescript
{
  name: string;
  description?: string;
}
```

**Success Response**: Full `Role` object.

**Error Codes**: `ROLE_ALREADY_EXISTS`

---

### `role.assign`

**Headers**: `correlationId`, `userId` (admin), `role` (`ADMIN`)

**Payload**:

```typescript
{
  userId: string;
  roleId: string;
}
```

**Success Response**: Updated `User` object.

**Error Codes**: `NOT_FOUND` (user or role)

---

### `role.delete`

**Headers**: `correlationId`, `userId` (admin), `role` (`ADMIN`)

**Payload**:

```typescript
{
  roleId: string;
}
```

**Success Response**: `{ success: true }`

**Error Codes**: `NOT_FOUND`, `SYSTEM_ROLE_PROTECTED`, `ROLE_IN_USE`

---

## Config Management Patterns (Admin-Only)

### `config.get`

**Headers**: `correlationId`, `userId` (admin), `role` (`ADMIN`)

**Payload**:

```typescript
{
  key: string;
}
```

**Success Response**: `SystemConfig` object or `null`.

---

### `config.update`

**Headers**: `correlationId`, `userId` (admin), `role` (`ADMIN`)

**Payload**:

```typescript
{
  key: string;
  value: string;
}
```

**Success Response**: Updated `SystemConfig` object.

---

## Pattern Summary

| Pattern                | Auth Level    | Use Case           | Side Effects                                 |
| ---------------------- | ------------- | ------------------ | -------------------------------------------- |
| `auth.register`        | Public        | RegisterUser       | Creates user record                          |
| `auth.login`           | Public        | Login              | Creates refresh token                        |
| `auth.refresh-token`   | Public        | RefreshToken       | Rotates token pair; revokes family on replay |
| `auth.logout`          | Authenticated | Logout             | Revokes current-session refresh tokens       |
| `auth.change-password` | Authenticated | ChangePassword     | Updates password, revokes all refresh tokens |
| `user.create`          | Admin         | CreateUser         | Creates user with ACTIVE status              |
| `user.approve`         | Admin         | ApproveUser        | Updates user status to ACTIVE                |
| `user.reject`          | Admin         | RejectUser         | Hard-deletes PII + writes anonymized audit   |
| `user.deactivate`      | Admin         | DeactivateUser     | Deactivates user, revokes all refresh tokens |
| `role.create`          | Admin         | CreateRole         | Creates custom role                          |
| `role.assign`          | Admin         | AssignRole         | Updates user roleId                          |
| `role.delete`          | Admin         | DeleteRole         | Deletes custom role                          |
| `config.get`           | Admin         | GetSystemConfig    | None (read-only)                             |
| `config.update`        | Admin         | UpdateSystemConfig | Updates config value                         |

## Observability Contract

- Every processing log line in `auth-service` MUST include the `correlationId` from the incoming message headers.
- All logs MUST use Pino structured JSON format.
- `auth-service` MUST NOT decode JWT tokens — it receives `userId` and `role` from message headers only.
