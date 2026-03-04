# Quickstart: Phase 1 — Identity & Access Management (IAM)

## Goal

Stand up the complete IAM system: auth-service with user/role/token management, API Gateway IAM mutations/queries, and frontend login/register/dashboard pages with Storybook-documented UI components.

## Prerequisites

- Node.js 22+ (monorepo already bootstrapped from Phase 0)
- pnpm installed
- Docker running (for PostgreSQL, RabbitMQ via `docker-compose.yml`)
- Existing monorepo from `001-init-architecture-spec` fully operational

## 1) Apply Prisma Schema Migration

Update the auth-service Prisma schema with new models (`User` extended fields, `Role`, `RefreshToken`, `SystemConfig`, `AccountStatus` enum) and generate a new migration.

```bash
cd apps/auth-service
npx prisma migrate dev --name add-iam-entities
npx prisma generate
```

**Verify**: The migration creates `users` (extended), `roles`, `refresh_tokens`, and `system_configs` tables in the auth-service PostgreSQL database.

## 2) Run Database Seed

Execute the idempotent seed script to create system roles, initial admin user, and default system config.

```bash
cd apps/auth-service
npx prisma db seed
```

**Verify**:

- System roles `ADMIN` and `USER` exist with `isSystem: true`
- Admin user exists with `status: ACTIVE`, hashed password, and ADMIN role
- `registrationApprovalRequired` config exists with value `"true"`
- Running seed again produces no duplicates and no errors

## 3) Configure Environment Variables

Add/update environment variables for auth-service:

```env
# auth-service
JWT_SECRET=<strong-random-secret>
JWT_EXPIRATION=30m
REFRESH_TOKEN_TTL_DAYS=7
ADMIN_EMAIL=admin@example.com
ADMIN_PASSWORD=<strong-admin-password>
ADMIN_USERNAME=admin
PASSWORD_EXPIRY_DAYS=90
BCRYPT_SALT_ROUNDS=12
```

Add/update for api-gateway:

```env
# api-gateway
JWT_SECRET=<same-secret-as-auth-service>
```

## 4) Install New Dependencies

```bash
# auth-service
cd apps/auth-service
pnpm add @nestjs/jwt bcrypt
pnpm add -D @types/bcrypt

# api-gateway (if not already present)
cd apps/api-gateway
pnpm add @nestjs/jwt

# web
cd apps/web
# No new deps expected beyond existing Next.js + Apollo setup
```

## 5) Start All Services

From repository root:

```bash
pnpm dev
```

This starts `apps/web`, `apps/api-gateway`, `apps/auth-service`, and `apps/inventory-service` via Turborepo.

## 6) Validate Public Registration

Call the `register` GraphQL mutation with valid fields:

```graphql
mutation {
  register(
    input: {
      username: "testuser"
      email: "test@example.com"
      password: "Test1234"
      firstName: "Test"
      lastName: "User"
    }
  ) {
    success
    message
    requiresApproval
  }
}
```

**Verify**:

- Response returns `requiresApproval: true` (default config)
- User is created in database with `status: PENDING_APPROVAL` and `role: USER`
- Attempting to login with these credentials returns `ACCOUNT_PENDING_APPROVAL`

## 7) Validate Admin Login + Token Refresh

Login with seeded admin credentials:

```graphql
mutation {
  login(input: { email: "admin@example.com", password: "<admin-password>" }) {
    accessToken
    refreshToken
    passwordExpired
  }
}
```

**Verify**:

- Returns `accessToken` (JWT, 30 min TTL) and `refreshToken` (opaque, 7 day TTL)
- `passwordExpired` is `false` (just seeded)
- Access token contains `sub`, `email`, `role: "ADMIN"`, `passwordExpired: false`

Use the refresh token:

```graphql
mutation {
  refreshToken {
    accessToken
    refreshToken
  }
}
```

**Verify**:

- Refresh token is read from HttpOnly cookie (no token argument)
- Returns new token pair
- Original refresh token is now invalid (replay returns error)
- Replaying the original token revokes the entire token family

Validate logout:

```graphql
mutation {
  logout
}
```

**Verify**:

- Session cookies are cleared/expired by server
- Subsequent `refreshToken` call fails until re-login

## 8) Validate Admin User Approval

With admin JWT, approve the pending user:

```graphql
mutation {
  approveUser(userId: "<pending-user-id>") {
    id
    status
  }
}
```

**Verify**:

- User status changes to `ACTIVE`
- The approved user can now login successfully

## 9) Validate RBAC Guards

Attempt admin-only operations with a non-admin JWT:

```graphql
mutation {
  createUser(input: { ... }) { id }
}
```

**Verify**: Returns `FORBIDDEN` error.

## 10) Validate Password Expiration Flow

Set up a user whose `passwordChangedAt` is >90 days ago (manually in DB for testing).

**Verify**:

- Login returns `passwordExpired: true`
- All mutations/queries except `changePassword` and `refreshToken` return `PASSWORD_CHANGE_REQUIRED`
- After `changePassword` with valid current + new password: `passwordChangedAt` updates, old refresh tokens are revoked, user can login normally

## 11) Validate Registration Bypass Config

As admin, toggle the config:

```graphql
mutation {
  updateSystemConfig(input: { key: "registrationApprovalRequired", value: "false" }) {
    key
    value
  }
}
```

Register a new user:

**Verify**:

- New registration creates user with `status: ACTIVE` (no approval needed)
- Existing `PENDING_APPROVAL` users are NOT automatically activated
- Toggling back to `"true"` causes new registrations to require approval again

## 12) Validate Storybook Components

```bash
cd packages/ui
pnpm storybook
```

**Verify**:

- `LoginForm` is visible with states: Default, Hover, FocusVisible, Disabled, Loading, Error, PendingApproval
- `RegisterForm` is visible with states: Default, Loading, Error, Success (Awaiting Approval), Success (Immediate)
- `TopBar` is visible with states: Default, Loading, Collapsed, Username Fallback
- `Sidebar` is visible with states: Expanded, Collapsed, Active-Link, Empty
- `DashboardLayout` is visible with states: Default, Sidebar-Collapsed
- All components use design tokens (no hardcoded colors/spacing)
- All components have visible focus states for keyboard navigation

## 13) Validate Web Application Pages

Navigate to the running `apps/web`:

- **`/login`**: Renders `LoginForm`. Successful login stores session tokens in HttpOnly cookies and redirects to `/dashboard`. Already-authenticated users are redirected to `/dashboard`.
- **`/register`**: Renders `RegisterForm`. Successful registration shows "awaiting approval" message. Already-authenticated users are redirected to `/dashboard`.
- **`/dashboard`**: Renders `DashboardLayout` with user name in TopBar. Logout clears cookies and redirects to `/login`. Unauthenticated visitors are redirected to `/login`.
- **`/change-password`**: Users with expired passwords are forced here. Successful password change allows normal access.

## 14) Validate Observability

For one end-to-end login request:

**Verify**:

- All gateway logs include `correlationId`
- All auth-service logs for the same request include the same `correlationId`
- Auth-service does NOT decode or log JWT tokens
- All logs are structured JSON (Pino)

## 15) Run Unit Tests

```bash
pnpm test --filter=auth-service
```

**Verify**:

- All 13 use cases have unit tests with mocked repositories
- No real database connections in unit tests
- Application layer coverage ≥90%
- All tests pass with 100% strict TypeScript (no `any`)
