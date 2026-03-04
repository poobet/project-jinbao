# Contract: Gateway GraphQL Interface — IAM Operations

## Purpose

Define the client-facing synchronous GraphQL API boundary for all Identity & Access Management operations exposed by the API Gateway. Extends the base gateway contract from `specs/001-init-architecture-spec/contracts/gateway-graphql-contract.md`.

## Transport

- **Protocol**: HTTP(S)
- **Endpoint**: `POST /graphql`
- **Schema Strategy**: Code-First (NestJS `@nestjs/graphql` decorators)
- **Interaction Style**: Request/response (synchronous)

---

## Public Mutations (No Authentication Required)

### `register`

Creates a new user account. Status is determined by `REGISTRATION_APPROVAL_REQUIRED` system config.

```graphql
type Mutation {
  register(input: RegisterInput!): RegisterResponse!
}

input RegisterInput {
  username: String!
  email: String!
  password: String!
  firstName: String!
  lastName: String!
}

type RegisterResponse {
  success: Boolean!
  message: String!
  requiresApproval: Boolean!
}
```

**Gateway Behavior**: Forwards to RabbitMQ pattern `auth.register`. No JWT required. No `userId`/`role` headers injected.

**Error Codes**:

- `USER_ALREADY_EXISTS` — duplicate email or username
- `WEAK_PASSWORD` — password fails complexity rules (min 8 chars, 1 upper, 1 lower, 1 digit)

---

### `login`

Authenticates a user and returns tokens via httpOnly cookies (set by BFF API route).

```graphql
type Mutation {
  login(input: LoginInput!): LoginResponse!
}

input LoginInput {
  email: String!
  password: String!
}

type LoginResponse {
  accessToken: String!
  refreshToken: String!
  passwordExpired: Boolean!
}
```

**Gateway Behavior**: Forwards to RabbitMQ pattern `auth.login`. No JWT required. No `userId`/`role` headers injected.

**Error Codes**:

- `INVALID_CREDENTIALS` — wrong email/password combination
- `ACCOUNT_PENDING_APPROVAL` — user status is `PENDING_APPROVAL`
- `ACCOUNT_DISABLED` — user status is `DEACTIVATED`

**Note**: The `accessToken` and `refreshToken` are returned in the GraphQL response. The Next.js BFF API route (`/api/auth/login`) proxies this call, extracts the tokens, sets them as httpOnly cookies, and returns a sanitized response to the browser (without raw tokens).

---

### `refreshToken`

Exchanges a valid refresh token for a new access token + refresh token pair (rotation).

```graphql
type Mutation {
  refreshToken: RefreshTokenResponse!
}

type RefreshTokenResponse {
  accessToken: String!
  refreshToken: String!
}
```

**Gateway Behavior**: Reads refresh token from HttpOnly cookie (no GraphQL token argument), forwards to RabbitMQ pattern `auth.refresh-token`. No JWT required in Authorization header.

**Error Codes**:

- `INVALID_REFRESH_TOKEN` — token not found or invalid
- `REFRESH_TOKEN_EXPIRED` — token past its expiry
- `REFRESH_TOKEN_REVOKED` — token already consumed (replay detected → entire family revoked)
- `ACCOUNT_DISABLED` — user is deactivated

---

## Authenticated Mutations (Valid JWT Required)

### `logout`

Terminates the current authenticated session.

```graphql
type Mutation {
  logout: Boolean!
}
```

**Gateway Behavior**: Uses current auth context + refresh cookie to call `auth.logout`, clears/expires session cookies.

**Error Codes**:

- `UNAUTHENTICATED` — caller has no valid access session

---

### `changePassword`

Changes the authenticated user's password. Allowed even with `passwordExpired` tokens.

```graphql
type Mutation {
  changePassword(input: ChangePasswordInput!): ChangePasswordResponse!
}

input ChangePasswordInput {
  currentPassword: String!
  newPassword: String!
}

type ChangePasswordResponse {
  success: Boolean!
}
```

**Gateway Behavior**: Extracts `userId` and `role` from JWT, injects into RabbitMQ headers. Forwards to `auth.change-password`. Decorated with `@AllowExpiredPassword()` to bypass `PasswordExpiredGuard`.

**Error Codes**:

- `INVALID_CREDENTIALS` — current password is wrong
- `WEAK_PASSWORD` — new password fails complexity rules

---

## Admin-Only Mutations (JWT with `ADMIN` Role Required)

### `createUser`

Creates a new user with `status: ACTIVE` and an explicit role.

```graphql
type Mutation {
  createUser(input: CreateUserInput!): User!
}

input CreateUserInput {
  username: String!
  email: String!
  password: String!
  firstName: String!
  lastName: String!
  roleId: String!
}

type User {
  id: String!
  username: String!
  email: String!
  firstName: String!
  lastName: String!
  status: AccountStatus!
  roleId: String!
  createdAt: DateTime!
}

enum AccountStatus {
  PENDING_APPROVAL
  ACTIVE
  DEACTIVATED
}
```

**Gateway Behavior**: Validates JWT has `ADMIN` role via `RolesGuard`. Injects `userId`/`role` into RabbitMQ headers. Forwards to `user.create`.

**Error Codes**:

- `FORBIDDEN` — caller is not ADMIN
- `USER_ALREADY_EXISTS` — duplicate email or username
- `WEAK_PASSWORD` — password fails complexity rules
- `NOT_FOUND` — role does not exist

---

### `approveUser`

Approves a pending user, setting their status to `ACTIVE`.

```graphql
type Mutation {
  approveUser(userId: String!, roleId: String): User!
}
```

**Gateway Behavior**: ADMIN guard → `user.approve` RabbitMQ pattern.

**Error Codes**:

- `FORBIDDEN` — caller is not ADMIN
- `NOT_FOUND` — user not found
- `INVALID_STATUS` — user is not `PENDING_APPROVAL`

---

### `rejectUser`

Rejects a pending user, hard-deleting account PII and writing an anonymized audit record.

```graphql
type Mutation {
  rejectUser(userId: String!): Boolean!
}
```

**Gateway Behavior**: ADMIN guard → `user.reject` RabbitMQ pattern.

**Error Codes**:

- `FORBIDDEN` — caller is not ADMIN
- `NOT_FOUND` — user not found
- `INVALID_STATUS` — user is not `PENDING_APPROVAL`

---

### `deactivateUser`

Deactivates an active user and revokes all their refresh tokens.

```graphql
type Mutation {
  deactivateUser(userId: String!): User!
}
```

**Gateway Behavior**: ADMIN guard → `user.deactivate` RabbitMQ pattern.

**Error Codes**:

- `FORBIDDEN` — caller is not ADMIN
- `NOT_FOUND` — user not found

---

### `createRole`

Creates a new custom role.

```graphql
type Mutation {
  createRole(input: CreateRoleInput!): Role!
}

input CreateRoleInput {
  name: String!
  description: String
}

type Role {
  id: String!
  name: String!
  description: String
  isSystem: Boolean!
}
```

**Gateway Behavior**: ADMIN guard → `role.create` RabbitMQ pattern.

**Error Codes**:

- `FORBIDDEN` — caller is not ADMIN
- `ROLE_ALREADY_EXISTS` — duplicate role name

---

### `deleteRole`

Deletes a custom role (not system roles).

```graphql
type Mutation {
  deleteRole(roleId: String!): Boolean!
}
```

**Gateway Behavior**: ADMIN guard → `role.delete` RabbitMQ pattern.

**Error Codes**:

- `FORBIDDEN` — caller is not ADMIN
- `NOT_FOUND` — role not found
- `SYSTEM_ROLE_PROTECTED` — attempting to delete a system role
- `ROLE_IN_USE` — role is assigned to active users

---

### `updateSystemConfig`

Updates a system configuration value at runtime.

```graphql
type Mutation {
  updateSystemConfig(input: UpdateSystemConfigInput!): SystemConfig!
}

input UpdateSystemConfigInput {
  key: String!
  value: String!
}

type SystemConfig {
  id: String!
  key: String!
  value: String!
  updatedAt: DateTime!
}
```

**Gateway Behavior**: ADMIN guard → `config.update` RabbitMQ pattern.

**Error Codes**:

- `FORBIDDEN` — caller is not ADMIN

---

## Admin-Only Queries

### `systemConfig`

Retrieves a system configuration value.

```graphql
type Query {
  systemConfig(key: String!): SystemConfig
}
```

**Gateway Behavior**: ADMIN guard → `config.get` RabbitMQ pattern.

---

## Guard Stack

| Guard                  | Scope                              | Purpose                                                                                   |
| ---------------------- | ---------------------------------- | ----------------------------------------------------------------------------------------- |
| `JwtAuthGuard`         | Global (APP_GUARD)                 | Authenticates JWT, attaches `req.user`. Public resolvers bypass via `@Public()` decorator |
| `RolesGuard`           | Per-resolver via `@Roles('ADMIN')` | Checks `role` claim against required roles                                                |
| `PasswordExpiredGuard` | Global (APP_GUARD)                 | Blocks all ops except `@AllowExpiredPassword()` resolvers when `passwordExpired: true`    |

**Execution order**: `JwtAuthGuard` → `RolesGuard` → `PasswordExpiredGuard`

---

## Cross-Cutting Contracts

- Every request generates a unique `correlationId` (existing middleware).
- All error responses follow the standardized `{ code, message }` shape from the base gateway contract.
- `PASSWORD_CHANGE_REQUIRED` error is returned for any operation (except `changePassword` and `refreshToken`) when `passwordExpired: true`.
