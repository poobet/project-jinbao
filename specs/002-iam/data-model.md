# Data Model: Phase 1 — Identity & Access Management (IAM)

## Entity: User

- **Description**: Represents a platform identity. Core entity for authentication, authorization, and user management.
- **Fields**:
  - `id` (string, UUID, required, unique, primary key)
  - `username` (string, required, unique)
  - `email` (string, required, unique)
  - `passwordHash` (string, required) — bcrypt hash of user password; plaintext MUST never be persisted (FR-011)
  - `firstName` (string, required)
  - `lastName` (string, required)
  - `status` (enum: `PENDING_APPROVAL` | `ACTIVE` | `DEACTIVATED`, required, default determined by registration context)
  - `roleId` (string, required, FK → Role.id)
  - `passwordChangedAt` (datetime, required, set to `now()` on creation and on password change)
  - `createdAt` (datetime, required, auto-generated)
  - `updatedAt` (datetime, required, auto-updated)
- **Validation Rules**:
  - `email` must be valid email format and unique across all users.
  - `username` must be unique across all users.
  - Password (before hashing) must be ≥8 chars, at least 1 uppercase, 1 lowercase, 1 digit (FR-002).
  - `status` transitions: `PENDING_APPROVAL → ACTIVE` (via approve), `PENDING_APPROVAL → deleted` (via reject + anonymized audit), `ACTIVE → DEACTIVATED` (via deactivate). No reverse transitions.
- **State Transitions**:
  - On self-registration (approval required): `→ PENDING_APPROVAL`
  - On self-registration (approval bypassed): `→ ACTIVE`
  - On admin-created user: `→ ACTIVE`
  - On admin approve: `PENDING_APPROVAL → ACTIVE`
  - On admin reject: `PENDING_APPROVAL → deleted`
  - On admin deactivate: `ACTIVE → DEACTIVATED`
- **Relationships**:
  - Many-to-one with `Role` (via `roleId`)
  - One-to-many with `RefreshToken` (via `userId`)

### Prisma Schema

```prisma
enum AccountStatus {
  PENDING_APPROVAL
  ACTIVE
  DEACTIVATED
}

model User {
  id                String        @id @default(uuid())
  username          String        @unique
  email             String        @unique
  passwordHash      String
  firstName         String
  lastName          String
  status            AccountStatus @default(PENDING_APPROVAL)
  roleId            String
  passwordChangedAt DateTime      @default(now())
  createdAt         DateTime      @default(now())
  updatedAt         DateTime      @updatedAt

  role          Role           @relation(fields: [roleId], references: [id])
  refreshTokens RefreshToken[]

  @@map("users")
}
```

### Domain Entity Interface

```typescript
export interface User {
  readonly id: string;
  readonly username: string;
  readonly email: string;
  readonly passwordHash: string;
  readonly firstName: string;
  readonly lastName: string;
  readonly status: AccountStatus;
  readonly roleId: string;
  readonly passwordChangedAt: Date;
  readonly createdAt: Date;
  readonly updatedAt: Date;
}

export enum AccountStatus {
  PENDING_APPROVAL = 'PENDING_APPROVAL',
  ACTIVE = 'ACTIVE',
  DEACTIVATED = 'DEACTIVATED',
}
```

---

## Entity: Role

- **Description**: Represents an access level. System roles are protected; custom roles are freely manageable.
- **Fields**:
  - `id` (string, UUID, required, unique, primary key)
  - `name` (string, required, unique) — e.g., `ADMIN`, `USER`, `MANAGER`
  - `description` (string, optional)
  - `isSystem` (boolean, required, default `false`) — `true` for seeded system roles that cannot be deleted or renamed
  - `createdAt` (datetime, required, auto-generated)
  - `updatedAt` (datetime, required, auto-updated)
- **Validation Rules**:
  - `name` must be unique across all roles.
  - System roles (`isSystem: true`) cannot be deleted or renamed (FR-031): returns `SYSTEM_ROLE_PROTECTED`.
  - Custom roles (`isSystem: false`) can only be deleted if no active users are assigned (FR-032): returns `ROLE_IN_USE`.
- **Relationships**:
  - One-to-many with `User` (via `roleId`)

### Prisma Schema

```prisma
model Role {
  id          String   @id @default(uuid())
  name        String   @unique
  description String?
  isSystem    Boolean  @default(false)
  createdAt   DateTime @default(now())
  updatedAt   DateTime @updatedAt

  users User[]

  @@map("roles")
}
```

### Domain Entity Interface

```typescript
export interface Role {
  readonly id: string;
  readonly name: string;
  readonly description: string | null;
  readonly isSystem: boolean;
  readonly createdAt: Date;
  readonly updatedAt: Date;
}
```

---

## Entity: RefreshToken

- **Description**: Server-side record of a refresh token issued alongside an access token. Supports single-use rotation and family-based revocation.
- **Fields**:
  - `id` (string, UUID, required, unique, primary key)
  - `tokenHash` (string, required, unique) — SHA-256 hash of the opaque refresh token string
  - `userId` (string, required, FK → User.id, indexed)
  - `familyId` (string, UUID, required, indexed) — groups tokens in a rotation chain for family revocation
  - `isRevoked` (boolean, required, default `false`) — set to `true` on consumption or family revocation
  - `expiresAt` (datetime, required) — token expiration (~7 days from issuance)
  - `createdAt` (datetime, required, auto-generated)
- **Validation Rules**:
  - `tokenHash` must be unique (one hash per token).
  - On refresh: token must not be revoked AND must not be expired.
  - On replay detection (revoked token presented): ALL tokens with the same `familyId` must be revoked.
  - On user deactivation: ALL tokens for that `userId` must be revoked immediately (FR-033).
  - On password change: ALL tokens for that `userId` must be revoked (FR-036).
- **Relationships**:
  - Many-to-one with `User` (via `userId`)

### Prisma Schema

```prisma
model RefreshToken {
  id        String   @id @default(uuid())
  tokenHash String   @unique
  userId    String
  familyId  String
  isRevoked Boolean  @default(false)
  expiresAt DateTime
  createdAt DateTime @default(now())

  user User @relation(fields: [userId], references: [id])

  @@index([userId])
  @@index([familyId])
  @@map("refresh_tokens")
}
```

### Domain Entity Interface

```typescript
export interface RefreshToken {
  readonly id: string;
  readonly tokenHash: string;
  readonly userId: string;
  readonly familyId: string;
  readonly isRevoked: boolean;
  readonly expiresAt: Date;
  readonly createdAt: Date;
}
```

---

## Entity: SystemConfig

- **Description**: Key-value store for system-level runtime configuration. Phase 1 contains one record: `registrationApprovalRequired`.
- **Fields**:
  - `id` (string, UUID, required, unique, primary key)
  - `key` (string, required, unique) — configuration key name
  - `value` (string, required) — JSON-encoded configuration value
  - `createdAt` (datetime, required, auto-generated)
  - `updatedAt` (datetime, required, auto-updated)
- **Validation Rules**:
  - `key` must be unique.
  - `value` must be valid JSON string.
  - For `registrationApprovalRequired`: value must parse to a boolean.
- **Seeded Records**:
  - `{ key: "registrationApprovalRequired", value: "true" }` — default is `true` (approval required).

### Prisma Schema

```prisma
model SystemConfig {
  id        String   @id @default(uuid())
  key       String   @unique
  value     String
  createdAt DateTime @default(now())
  updatedAt DateTime @updatedAt

  @@map("system_configs")
}
```

### Domain Entity Interface

```typescript
export interface SystemConfig {
  readonly id: string;
  readonly key: string;
  readonly value: string;
  readonly createdAt: Date;
  readonly updatedAt: Date;
}
```

---

## Entity: RejectedUserAudit

- **Description**: Anonymized audit trail written when `rejectUser` is executed and pending-user PII is hard-deleted.
- **Fields**:
  - `id` (string, UUID, required, unique, primary key)
  - `userIdHash` (string, required) — deterministic hash for non-PII traceability
  - `reason` (string, optional)
  - `rejectedBy` (string, required) — admin user id
  - `correlationId` (string, required)
  - `createdAt` (datetime, required, auto-generated)
- **Validation Rules**:
  - Must not persist plaintext email/username/name values.
  - Must be created within the same unit of work as pending-account deletion.

### Prisma Schema

```prisma
model RejectedUserAudit {
  id            String   @id @default(uuid())
  userIdHash    String
  reason        String?
  rejectedBy    String
  correlationId String
  createdAt     DateTime @default(now())

  @@index([userIdHash])
  @@index([createdAt])
  @@map("rejected_user_audits")
}
```

### Domain Entity Interface

```typescript
export interface RejectedUserAudit {
  readonly id: string;
  readonly userIdHash: string;
  readonly reason: string | null;
  readonly rejectedBy: string;
  readonly correlationId: string;
  readonly createdAt: Date;
}
```

---

## Repository Interfaces

> Domain layer repository interfaces. Zero framework imports. Infrastructure layer provides Prisma implementations.

### UserRepository

```typescript
export interface UserRepository {
  findById(id: string): Promise<User | null>;
  findByEmail(email: string): Promise<User | null>;
  findByUsername(username: string): Promise<User | null>;
  create(input: CreateUserInput): Promise<User>;
  updateStatus(id: string, status: AccountStatus): Promise<User>;
  updateRole(id: string, roleId: string): Promise<User>;
  updatePassword(id: string, passwordHash: string, passwordChangedAt: Date): Promise<User>;
  delete(id: string): Promise<void>;
}

export interface CreateUserInput {
  readonly username: string;
  readonly email: string;
  readonly passwordHash: string;
  readonly firstName: string;
  readonly lastName: string;
  readonly status: AccountStatus;
  readonly roleId: string;
}
```

### RoleRepository

```typescript
export interface RoleRepository {
  findById(id: string): Promise<Role | null>;
  findByName(name: string): Promise<Role | null>;
  create(input: CreateRoleInput): Promise<Role>;
  delete(id: string): Promise<void>;
  countUsersByRoleId(roleId: string): Promise<number>;
}

export interface CreateRoleInput {
  readonly name: string;
  readonly description?: string;
  readonly isSystem?: boolean;
}
```

### RefreshTokenRepository

```typescript
export interface RefreshTokenRepository {
  findByTokenHash(tokenHash: string): Promise<RefreshToken | null>;
  create(input: CreateRefreshTokenInput): Promise<RefreshToken>;
  revokeById(id: string): Promise<void>;
  revokeByFamily(familyId: string): Promise<void>;
  revokeAllByUserId(userId: string): Promise<void>;
  deleteExpired(): Promise<number>;
}

export interface CreateRefreshTokenInput {
  readonly tokenHash: string;
  readonly userId: string;
  readonly familyId: string;
  readonly expiresAt: Date;
}
```

### SystemConfigRepository

```typescript
export interface SystemConfigRepository {
  findByKey(key: string): Promise<SystemConfig | null>;
  upsert(key: string, value: string): Promise<SystemConfig>;
}
```

### RejectedUserAuditRepository

```typescript
export interface RejectedUserAuditRepository {
  create(input: {
    userIdHash: string;
    reason?: string;
    rejectedBy: string;
    correlationId: string;
  }): Promise<RejectedUserAudit>;
}
```

---

## Use Cases (Application Layer)

> Each use case depends on repository interfaces only. No Prisma, no NestJS, no framework imports.

| Use Case             | Input                                                  | Output                                     | Dependencies                                          | Key Logic                                                                                                                                               |
| -------------------- | ------------------------------------------------------ | ------------------------------------------ | ----------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `Login`              | email/username, password                               | accessToken, refreshToken, passwordExpired | UserRepo, RefreshTokenRepo, JwtService, BcryptService | Check status → bcrypt verify → check 90-day expiry → sign JWT → create refresh token                                                                    |
| `RegisterUser`       | username, email, password, firstName, lastName         | User                                       | UserRepo, SystemConfigRepo, BcryptService             | Validate password complexity → check duplicate → read config → hash password → create user (PENDING/ACTIVE)                                             |
| `CreateUser`         | username, email, password, firstName, lastName, roleId | User                                       | UserRepo, RoleRepo, BcryptService                     | Validate password → check duplicate → verify role exists → hash → create user (ACTIVE)                                                                  |
| `ApproveUser`        | userId, roleId?                                        | User                                       | UserRepo, RoleRepo                                    | Verify user is PENDING_APPROVAL → update status to ACTIVE → optionally update role                                                                      |
| `RejectUser`         | userId                                                 | void                                       | UserRepo, RejectedUserAuditRepo                       | Verify user is PENDING_APPROVAL → write anonymized reject audit → hard-delete user                                                                      |
| `DeactivateUser`     | userId                                                 | User                                       | UserRepo, RefreshTokenRepo                            | Set status DEACTIVATED → revoke all refresh tokens                                                                                                      |
| `CreateRole`         | name, description?                                     | Role                                       | RoleRepo                                              | Check duplicate name → create role (isSystem: false)                                                                                                    |
| `AssignRole`         | userId, roleId                                         | User                                       | UserRepo, RoleRepo                                    | Verify both exist → update user roleId                                                                                                                  |
| `DeleteRole`         | roleId                                                 | void                                       | RoleRepo                                              | Verify not system role → verify no assigned users → delete                                                                                              |
| `RefreshToken`       | refreshToken (raw)                                     | accessToken, refreshToken (new)            | RefreshTokenRepo, UserRepo, JwtService                | Hash token → find → check revoked → check expired → check user status → revoke old → issue new pair with same familyId. On replay: revoke entire family |
| `Logout`             | userId, session context                                | void                                       | RefreshTokenRepo                                      | Revoke active refresh token(s) for current session and let gateway expire cookies                                                                        |
| `ChangePassword`     | userId, currentPassword, newPassword                   | void                                       | UserRepo, RefreshTokenRepo, BcryptService             | Verify current password → validate new password complexity → hash → update user → set passwordChangedAt → revoke all refresh tokens                     |
| `GetSystemConfig`    | key                                                    | SystemConfig                               | SystemConfigRepo                                      | Find by key → return                                                                                                                                    |
| `UpdateSystemConfig` | key, value                                             | SystemConfig                               | SystemConfigRepo                                      | Upsert key/value                                                                                                                                        |

---

## JWT Payload Structure

### Access Token Claims

```typescript
interface JwtPayload {
  sub: string; // userId
  email: string;
  role: string; // role name (e.g., 'ADMIN', 'USER')
  passwordExpired: boolean; // true if password is older than 90 days
  iat: number; // issued at (epoch seconds)
  exp: number; // expiration (epoch seconds, 15-30 min from iat)
}
```

### RabbitMQ Message Headers (injected by Gateway)

```typescript
interface RmqHeaders {
  correlationId: string;
  userId: string; // extracted from JWT sub claim
  role: string; // extracted from JWT role claim
}
```

---

## Seed Data

### System Roles

| name    | isSystem | description                                    |
| ------- | -------- | ---------------------------------------------- |
| `ADMIN` | `true`   | System administrator with full platform access |
| `USER`  | `true`   | Default role for self-registered users         |

### Admin User

| field             | source                                   |
| ----------------- | ---------------------------------------- |
| email             | `ADMIN_EMAIL` env var                    |
| username          | `admin` (or from env var)                |
| password          | `ADMIN_PASSWORD` env var → bcrypt hashed |
| firstName         | `Admin`                                  |
| lastName          | `User`                                   |
| status            | `ACTIVE`                                 |
| role              | `ADMIN` (references seeded ADMIN role)   |
| passwordChangedAt | `now()`                                  |

### System Config

| key                            | value    | description                                       |
| ------------------------------ | -------- | ------------------------------------------------- |
| `registrationApprovalRequired` | `"true"` | Default: new registrations require admin approval |
