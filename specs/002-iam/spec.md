# Feature Specification: Phase 1 — Identity & Access Management (IAM)

**Feature Branch**: `002-iam`  
**Created**: 2026-02-22  
**Status**: Draft  
**Input**: User description from `document/1-phase-user-role.md` — Phase 1 Identity & Access Management covering Auth Service, API Gateway IAM mutations, and Frontend Login.

## Clarifications

### Session 2026-02-22

- Q: Where are JWTs decoded — API Gateway or microservices? → A: **API Gateway only**. Microservices receive `userId` and `role` via injected RabbitMQ headers and trust them implicitly (Constitution §4).
- Q: Does `auth-service` expose any HTTP endpoints? → A: **No**. All communication is via RabbitMQ `@MessagePattern`. HTTP is forbidden for internal services (Constitution §2).
- Q: What hashing algorithm is used for passwords? → A: `bcrypt` as stated in the spec document.
- Q: Where is the JWT stored on the client? → A: Session tokens are stored in **HttpOnly + Secure + SameSite cookies** only; token storage in `localStorage`/`sessionStorage` is forbidden.
- Q: How are roles seeded? → A: Role creation is an explicit use case (`CreateRole`) callable by authorized users; initial seeding strategy is deferred to the data-model/migration phase.
- Q: Can any visitor self-register an account? → A: **Yes — with admin approval.** Any visitor can submit a registration form. The account is created with status `PENDING_APPROVAL` and cannot log in until an administrator explicitly approves it (status becomes `ACTIVE`).
- Q: How is the very first ADMIN user created (bootstrap problem)? → A: Via a **Prisma database seed script** (`prisma db seed`) that creates a default ADMIN user with credentials sourced from environment variables.
- Q: What is the JWT expiration & refresh strategy? → A: **Short-lived access token (15–30 min) + refresh token**. The access token has a short TTL; a separate refresh token with a longer TTL (e.g., 7 days) enables transparent session renewal without re-entering credentials. The API Gateway handles refresh transparently.
- Q: Are some roles system-protected (cannot be deleted/renamed) vs. freely manageable? → A: **Yes — system roles (`ADMIN`, `USER`) are seeded and protected** from deletion and renaming. Custom roles created by admins are freely manageable (create, rename, delete).
- Q: What are the password complexity requirements? → A: **Minimum 8 characters, at least 1 uppercase letter, 1 lowercase letter, and 1 digit.** No special character requirement.
- Q: Who can deactivate a user, and does deactivation revoke active sessions? → A: **Admin-only deactivation** that blocks login AND **immediately revokes all active refresh tokens** for that user. A deactivated user cannot continue using the system via an existing session.
- Q: Is there a password expiration policy? → A: **Yes — passwords expire every 90 days.** Users must change their password after 90 days; the system enforces this on login.
- Q: Can the admin approval requirement for self-registration be bypassed? → A: **Yes — via a configurable system setting.** When the `REGISTRATION_APPROVAL_REQUIRED` flag is set to `false`, self-registered users are created with `status: ACTIVE` immediately (no admin approval needed). Default is `true` (approval required). Administrators can toggle this setting at runtime without redeployment.

### Session 2026-03-03

- Q: What is the canonical `rejectUser` data-retention behavior? → A: Reject performs **PII hard-delete** for the pending account, while writing an **anonymized audit record** for traceability/compliance.
- Q: What is the canonical client token storage strategy? → A: Use **HttpOnly + Secure + SameSite cookies** for session tokens. Tokens MUST NOT be stored in `localStorage`/`sessionStorage`.
- Q: What CSRF strategy is required for cookie-based auth flows? → A: Use **SameSite + double-submit CSRF token** (`X-CSRF-Token` header must match CSRF cookie) on state-changing operations.
- Q: How is refresh token transported in `refreshToken`? → A: **Cookie-only**. `refreshToken` reads the HttpOnly refresh cookie at the gateway and does not accept refresh-token input arguments.
- Q: How is logout implemented with cookie sessions? → A: Add an authenticated **GraphQL `logout` mutation** that clears/expires session cookies at the gateway and revokes the caller's active refresh-token family.

## Assumptions

- **Self-registration with configurable approval**: Any visitor may register via the public `register` mutation. The resulting `status` is determined by the `REGISTRATION_APPROVAL_REQUIRED` system config flag:
  - `true` (default): account is created with `status: PENDING_APPROVAL`; login is blocked until an admin approves.
  - `false` (bypass): account is created with `status: ACTIVE` immediately; the user can log in right away.
    Administrators may also create users directly via `createUser`, which always sets `status: ACTIVE` regardless of the config.
- A role MUST be explicitly assigned when an admin creates a new user directly; the system defaults to `USER` if no role is specified.
- When a user self-registers, they are assigned the `USER` role automatically with `status: PENDING_APPROVAL`. The admin may override the role during approval.
- **Registration approval bypass config**: The `REGISTRATION_APPROVAL_REQUIRED` flag is stored in the `SystemConfig` table in PostgreSQL. The default value (`true`) is seeded by `prisma db seed`. Administrators can toggle it at runtime via an admin-only `updateSystemConfig` mutation; changes take effect immediately on the next `register` call without redeployment.
- `createRole` and `createUser` are administrator-only operations enforced at API Gateway authorization level. `register` is a public mutation requiring no authentication.
- **Admin bootstrap**: The initial ADMIN user is created via `prisma db seed` using credentials from environment variables (`ADMIN_EMAIL`, `ADMIN_PASSWORD`, etc.). The seed script is idempotent — it skips creation if the admin already exists.
- **JWT token strategy**: Access tokens are short-lived (15–30 min). A separate refresh token (TTL ~7 days) is issued alongside the access token on login. When the access token expires, the client (or gateway) uses the refresh token to obtain a new access token transparently. Refresh tokens are single-use (rotated on each refresh) and stored server-side for revocation support.
- **System vs. custom roles**: The roles `ADMIN` and `USER` are **system roles** — they are seeded by the Prisma seed script and cannot be deleted or renamed. All other roles created by administrators are custom roles and can be freely created, renamed, or deleted.
- **Password complexity**: Passwords must be at least 8 characters long and contain at least one uppercase letter, one lowercase letter, and one digit. No special character requirement. Validation is enforced at the application layer (`RegisterUser` use case) before bcrypt hashing.
- **User deactivation**: Only administrators can deactivate a user account (set `isActive: false`). Deactivation immediately revokes all active refresh tokens for that user, preventing session continuation. The deactivated user's short-lived access token remains technically valid until it expires (max 30 min), but no new tokens can be obtained.
- **Password expiration**: Passwords expire after 90 days. On login, the system checks whether the user's password was last changed more than 90 days ago. If expired, the login succeeds but returns a `PASSWORD_EXPIRED` flag alongside the tokens, and the client MUST redirect to a password-change flow before granting access to the dashboard. The `User` entity tracks `passwordChangedAt` to support this check.
- Login UI implementation in `apps/web` reuses `packages/ui` components and follows existing Tailwind + Storybook conventions already present in the monorepo.
- The `/dashboard` page is an authenticated shell that renders after login; it does **not** contain domain-specific widgets in Phase 1 — only the layout skeleton (TopBar + Sidebar + content area).
- TopBar displays the current user's name (from an authenticated `me` query response) and a logout action.
- **Client token storage**: Access and refresh tokens are stored in `HttpOnly`, `Secure`, `SameSite` cookies. Client-side JavaScript MUST NOT read or persist session tokens in `localStorage` or `sessionStorage`.
- Sidebar renders navigation links; the link list is data-driven so it can be extended in later phases without changing the component internals.
- All new layout components (`TopBar`, `Sidebar`, `DashboardLayout`) are built **Storybook-first**: stories are reviewed and approved before integrating into `apps/web`.
- **Phase gate (Storybook-first)**: User Management UI components (`UserTable`, `CreateUserForm`) and Role Management UI components (`RoleTable`, `AssignRoleForm`) MUST have fully documented Storybook stories reviewed and approved before work on the next phase begins. These UI components are scoped to a future sub-phase within Phase 1 and are **not** required for the initial backend + login implementation to ship.

## User Scenarios & Testing _(mandatory)_

### User Story 1 — Secure User Login (Priority: P1)

As a registered user, I need to authenticate with my credentials so that I receive a JWT token and gain access to the application.

**Why this priority**: Login is the entry point for all authenticated features; nothing else works without it.

**Independent Test**: Can be fully tested by sending a `login` GraphQL mutation with valid credentials and asserting a signed JWT is returned; separately, the `Login` use case in `auth-service` must pass unit tests using a mocked user repository and mocked bcrypt comparison.

**Acceptance Scenarios**:

1. **Given** a registered user with `status: ACTIVE`, valid `username`/`email` and `password`, **When** the `login` mutation is called on the API Gateway, **Then** the gateway forwards the request via RabbitMQ to `auth-service`, which verifies the credentials (bcrypt compare) and returns a signed JWT to the gateway, which returns it to the client.
2. **Given** incorrect credentials are supplied, **When** the `login` mutation is called, **Then** `auth-service` returns a standardized error `{ code: "INVALID_CREDENTIALS", message: "..." }` and the client receives a GraphQL error — no JWT is issued.
3. **Given** a user with `status: PENDING_APPROVAL` attempts to log in, **When** the `login` mutation is called, **Then** authentication is rejected with `{ code: "ACCOUNT_PENDING_APPROVAL", message: "Your account is awaiting administrator approval" }`.
4. **Given** a user with `status: DEACTIVATED` attempts to log in, **When** the `login` mutation is called, **Then** authentication is rejected with `{ code: "ACCOUNT_DISABLED", message: "..." }`.

---

### User Story 2 — Public Self-Registration (Priority: P1)

As a visitor, I need to register for an account so that I can request access to the platform and wait for administrator approval.

**Why this priority**: Self-registration is the primary onboarding path for new users; without it, the only way in is via admin-created accounts.

**Independent Test**: Can be fully tested by calling the public `register` mutation and verifying a user is persisted with `status: PENDING_APPROVAL` and the `USER` role; the `RegisterUser` use case must pass unit tests using a mocked repository without touching a real database.

**Acceptance Scenarios**:

1. **Given** a visitor submits valid registration fields (`username`, `email`, `password`, `firstName`, `lastName`), **When** the `register` mutation is called, **Then** a new User entity is created with `status: PENDING_APPROVAL`, `role: USER`, and a bcrypt-hashed password. The response confirms the submission without issuing a JWT.
2. **Given** a registration with a duplicate `email` or `username`, **When** the `register` mutation is called, **Then** `auth-service` returns `{ code: "USER_ALREADY_EXISTS", message: "..." }` and no duplicate user is created.
3. **Given** a registration with a password that fails complexity rules, **When** the `register` mutation is called, **Then** `{ code: "WEAK_PASSWORD" }` is returned and no user is created.
4. **Given** a successful registration, **When** the registrant attempts to log in immediately, **Then** login is rejected with `{ code: "ACCOUNT_PENDING_APPROVAL" }`.

---

### User Story 3 — Admin User Management (Priority: P1)

As an administrator, I need to review pending registrations and approve or reject them, and also create user accounts directly, so that access to the platform is controlled.

**Why this priority**: Admin approval is the security gate that controls who gains platform access from self-registration.

**Independent Test**: Can be fully tested by calling the `approveUser` mutation with an ADMIN-role JWT on a `PENDING_APPROVAL` user and verifying their `status` becomes `ACTIVE`; the `ApproveUser` use case must pass unit tests with a mocked user repository.

**Acceptance Scenarios**:

1. **Given** a `PENDING_APPROVAL` user exists, **When** an authenticated admin calls `approveUser(userId, roleId?)`, **Then** the user's `status` is set to `ACTIVE` and (optionally) their role is updated. The user can now log in.
2. **Given** a `PENDING_APPROVAL` user exists, **When** an authenticated admin calls `rejectUser(userId)`, **Then** the user's account PII is permanently removed, an anonymized rejection audit record is stored, and the user cannot log in.
3. **Given** an authenticated administrator, **When** the `createUser` mutation is called with a valid payload (`username`, `email`, `password`, `firstName`, `lastName`, `roleId`), **Then** a new user is created with `status: ACTIVE` immediately (no approval required for admin-created accounts).
4. **Given** a non-admin user attempts `approveUser` or `rejectUser`, **When** the gateway evaluates the JWT, **Then** the request is rejected with `FORBIDDEN`.

---

### User Story 4 — Role Management (Priority: P2)

As an administrator, I need to create roles and assign them to users so that access can be controlled by role across the platform.

**Why this priority**: RBAC is a foundational governance requirement; without roles, fine-grained access control is impossible.

**Independent Test**: Can be fully tested by calling the `createRole` mutation as an authenticated admin, verifying the role entity is persisted; `AssignRole` use case must pass unit tests with mocked role and user repositories.

**Acceptance Scenarios**:

1. **Given** an authenticated admin user, **When** the `createRole` mutation is called with a unique `name` and optional `description`, **Then** the role is created in `auth-service` and persisted to PostgreSQL.
2. **Given** an authenticated admin user and a valid `userId` + `roleId`, **When** the `AssignRole` use case is invoked, **Then** the user's `roleId` is updated and the change is persisted.
3. **Given** a non-admin user attempts to call `createRole`, **When** the gateway evaluates the JWT role claim, **Then** the request is rejected with a `FORBIDDEN` error before reaching `auth-service`.
4. **Given** a duplicate role name, **When** `createRole` is called, **Then** `auth-service` returns `{ code: "ROLE_ALREADY_EXISTS", message: "..." }`.

---

### User Story 5 — Authenticated Context Propagation (Priority: P1)

As a backend service, I need to receive the authenticated user's identity (userId, role) via RabbitMQ message headers so that I can enforce business rules without decoding a JWT.

**Why this priority**: Correct context propagation is critical for all downstream authorization decisions; it enforces the gateway-owned auth boundary from the Constitution.

**Independent Test**: Can be fully tested by sending an authenticated request and inspecting the RabbitMQ message at the `auth-service` consumer to confirm `userId` and `role` are present in message headers.

**Acceptance Scenarios**:

1. **Given** a valid JWT is present in the incoming request, **When** the gateway processes any mutation/query, **Then** it extracts `userId` and `role` from the token and injects them into the outbound RabbitMQ message headers.
2. **Given** a service receives a RabbitMQ message, **When** the message is consumed, **Then** the service reads `userId` and `role` from headers without performing any JWT decoding.

---

### User Story 6 — Login UI (Priority: P1)

As a user, I need a login page with a reusable form component so that I can authenticate through the web application.

**Why this priority**: This is the user-facing entry point for the entire platform; it must be ready alongside the backend auth flow.

**Independent Test**: Can be fully tested by running Storybook and confirming `LoginForm` renders all documented states; separately, the `/login` page in `apps/web` must successfully call the Apollo `login` mutation and redirect to `/dashboard` on success.

**Acceptance Scenarios**:

1. **Given** the `LoginForm` component exists in `packages/ui`, **When** Storybook is started, **Then** the component is listed with at least three documented states: Default, Loading, and Error.
2. **Given** a user submits valid credentials on the `/login` page, **When** the Apollo `login` mutation succeeds, **Then** the server sets `HttpOnly`, `Secure`, `SameSite` session cookies and the user is redirected to `/dashboard`.
3. **Given** the mutation returns an `ACCOUNT_PENDING_APPROVAL` error, **When** the login fails, **Then** the `LoginForm` displays a descriptive "awaiting approval" message.
4. **Given** the mutation returns any other error, **When** the login fails, **Then** the `LoginForm` displays a descriptive error message without clearing the input fields.
5. **Given** an already-authenticated user visits `/login`, **When** the page loads, **Then** the user is automatically redirected to `/dashboard`.

---

### User Story 7 — Dashboard Layout & Navigation (Priority: P1)

As an authenticated user, I need a dashboard page with a top navigation bar and a sidebar menu so that I can navigate between platform sections after logging in.

**Why this priority**: The dashboard is the first screen users land on after login; it provides the navigational skeleton for every subsequent feature across all future phases.

**Independent Test**: Can be fully tested by running Storybook and confirming `TopBar`, `Sidebar`, and `DashboardLayout` render all documented states independently; separately, visiting `/dashboard` as an authenticated user in `apps/web` must show the layout with the user's display name in the TopBar and a collapsible sidebar with navigation links.

**Acceptance Scenarios**:

1. **Given** the `TopBar` component exists in `packages/ui`, **When** Storybook is started, **Then** it is listed with at minimum these documented states: Default (with user name displayed), Loading (skeleton placeholder for user name), and Collapsed (mobile-responsive layout).
2. **Given** the `Sidebar` component exists in `packages/ui`, **When** Storybook is started, **Then** it is listed with at minimum these documented states: Expanded (full labels), Collapsed (icons only), Active-Link (highlighted current route), and Empty (no navigation items).
3. **Given** the `DashboardLayout` component exists in `packages/ui`, **When** Storybook is started, **Then** it composes `TopBar` + `Sidebar` + a content slot, and is listed with at minimum these documented states: Default (both bars visible) and Sidebar-Collapsed.
4. **Given** an authenticated user navigates to `/dashboard`, **When** the page loads, **Then** the TopBar displays the user's `firstName` (or `username` fallback) from an authenticated `me` query, and shows a functional "Logout" action.
5. **Given** an authenticated user is on `/dashboard`, **When** the user clicks the "Logout" action in the TopBar, **Then** session cookies are invalidated/cleared (server-assisted logout) and the user is redirected to `/login`.
6. **Given** an authenticated user is on `/dashboard`, **When** the user clicks a sidebar navigation link, **Then** the active-link state visually highlights the current route.
7. **Given** an unauthenticated user (no valid JWT) navigates directly to `/dashboard`, **When** the page loads, **Then** the user is redirected to `/login`.

### Edge Cases

- What if `auth-service` is unavailable when the gateway forwards a `login` request via RabbitMQ?
  - **Resolution**: The gateway MUST fail-fast and return an HTTP 503 / GraphQL error immediately (consistent with architecture Constitution §2 fail-fast rule).
- What if the JWT secret is rotated while a user session is active?
  - **Resolution**: All tokens signed with the old secret become invalid; the gateway rejects them with HTTP 401 and the client must re-authenticate.
- What happens when `AssignRole` references a non-existent `userId` or `roleId`?
  - **Resolution**: `auth-service` MUST return `{ code: "NOT_FOUND", message: "User or Role not found" }`.
- What if an admin attempts to create a user with a password that does not meet complexity requirements (min 8 chars, 1 uppercase, 1 lowercase, 1 digit)?
  - **Resolution**: Validation occurs at the application layer (`RegisterUser` use case) before hashing; a `{ code: "WEAK_PASSWORD", message: "Password must be at least 8 characters with 1 uppercase, 1 lowercase, and 1 digit" }` error is returned.
- What if the RabbitMQ message carrying login payload is malformed or missing required fields?
  - **Resolution**: The `auth-service` controller MUST validate the incoming payload and return a standardized error without throwing an unhandled exception.
- What if `prisma db seed` is run multiple times or on an environment that already has the initial admin?
  - **Resolution**: The seed script MUST be idempotent — it checks for the admin by email and skips creation if the user already exists. It MUST NOT overwrite an existing admin's password.
- What if a refresh token is used after it has already been consumed (replay attack)?
  - **Resolution**: Refresh tokens are single-use. On each successful refresh, the old token is invalidated and a new one is issued (token rotation). If a consumed token is replayed, the system MUST revoke the entire token family and force re-authentication.
- What if the refresh token itself has expired (e.g., user inactive for >7 days)?
  - **Resolution**: The system returns an `{ code: "REFRESH_TOKEN_EXPIRED", message: "..." }` error and the client redirects to `/login` for full re-authentication.
- What if an admin attempts to delete or rename a system role (`ADMIN` or `USER`)?
  - **Resolution**: The system MUST reject the operation with `{ code: "SYSTEM_ROLE_PROTECTED", message: "System roles cannot be deleted or renamed" }`. System roles are identified by an `isSystem: true` flag on the Role entity.
- What if an admin deletes a custom role that is currently assigned to users?
  - **Resolution**: Deletion MUST be rejected with `{ code: "ROLE_IN_USE", message: "Cannot delete a role assigned to active users" }`. The admin must first reassign affected users to another role.
- What if a `PENDING_APPROVAL` user attempts to log in?
  - **Resolution**: The `Login` use case checks user `status` before credential verification. If `status === PENDING_APPROVAL`, it returns `{ code: "ACCOUNT_PENDING_APPROVAL" }` immediately without exposing credential validity.
- What if a user is deactivated while they have an active session (valid access token + refresh tokens)?
  - **Resolution**: All refresh tokens for the user are revoked immediately upon deactivation. The current access token remains valid until its short TTL expires (max 30 min), but the user cannot refresh it. On next refresh attempt, the system returns `{ code: "ACCOUNT_DISABLED" }` and the client redirects to `/login`.
- What if a user's password has expired (>90 days since last change) and they attempt to log in?
  - **Resolution**: The `Login` use case succeeds (credentials are valid) but returns a `passwordExpired: true` flag in the response. The client MUST redirect to a password-change screen instead of `/dashboard`. Access tokens issued with an expired password carry a `passwordExpired` claim; the gateway blocks all mutations/queries except `changePassword` until the password is updated.
- What if a user tries to reuse a recent password when changing it?
  - **Resolution**: In Phase 1, password history is not enforced. The user may reuse a previous password. Password history tracking is deferred to a future phase.
- What if the `REGISTRATION_APPROVAL_REQUIRED` config is toggled from `true` to `false` while users are already in `PENDING_APPROVAL` status?
  - **Resolution**: Existing `PENDING_APPROVAL` users are **not** automatically activated. The config change only affects new registrations. Admins must still manually approve or reject pre-existing pending accounts.
- What if the `REGISTRATION_APPROVAL_REQUIRED` config is toggled back to `true` after being `false`?
  - **Resolution**: New registrations will again produce `PENDING_APPROVAL` accounts. Users who registered while bypass was active and are already `ACTIVE` are unaffected.

## Requirements _(mandatory)_

### Functional Requirements

- **FR-001**: The system MUST provide a `Login` use case in `auth-service` that checks user `status`, verifies credentials via bcrypt, and returns a signed access token (short-lived, 15–30 min) and a refresh token (long-lived, ~7 days) on success. If `status` is `PENDING_APPROVAL`, return `{ code: "ACCOUNT_PENDING_APPROVAL" }`. If `status` is `DEACTIVATED`, return `{ code: "ACCOUNT_DISABLED" }`. If the password is older than 90 days, the response MUST include `passwordExpired: true`.
- **FR-002**: The system MUST provide a public `RegisterUser` use case in `auth-service` that validates the password against complexity rules (minimum 8 characters, at least 1 uppercase, 1 lowercase, 1 digit), hashes it via bcrypt, and persists a new User entity with `role: USER`. The resulting `status` is determined by the current value of the `REGISTRATION_APPROVAL_REQUIRED` system config: `PENDING_APPROVAL` if `true`, `ACTIVE` if `false`. No authentication is required to call this use case.
- **FR-002a**: The system MUST provide a `CreateUser` use case in `auth-service` (admin-only) that validates password complexity, hashes via bcrypt, and persists a new User entity with `status: ACTIVE` and an explicitly assigned role.
- **FR-003a**: The system MUST provide an `ApproveUser` use case in `auth-service` that sets a `PENDING_APPROVAL` user's `status` to `ACTIVE` and optionally updates their `roleId`. This use case is admin-only.
- **FR-003b**: The system MUST provide a `RejectUser` use case in `auth-service` that permanently deletes PII for a `PENDING_APPROVAL` user account and writes an anonymized rejection audit record. This use case is admin-only.
- **FR-003**: The system MUST provide a `CreateRole` use case in `auth-service` that creates a Role entity and persists it to PostgreSQL.
- **FR-004**: The system MUST provide an `AssignRole` use case in `auth-service` that updates a User entity's `roleId`.
- **FR-005**: `auth-service` MUST expose all use-case entry points exclusively via RabbitMQ `@MessagePattern` (`auth.login`, `auth.register`, `auth.refresh-token`, `auth.logout`, `auth.change-password`, `user.create`, `user.approve`, `user.reject`, `user.deactivate`, `role.create`, `role.assign`, `role.delete`, `config.get`, `config.update`). No HTTP endpoints are permitted.
- **FR-006**: The API Gateway MUST expose GraphQL Code-First mutations: `register` (public), `login` (public), `refreshToken` (public), `logout` (authenticated), `changePassword` (authenticated), `createUser` (admin-only), `approveUser` (admin-only), `rejectUser` (admin-only), `createRole` (admin-only), `deleteRole` (admin-only), `deactivateUser` (admin-only), `updateSystemConfig` (admin-only); and queries: `me` (authenticated), `systemConfig` (admin-only).
- **FR-007**: The API Gateway MUST extract `userId` and `role` from a validated JWT and inject them as RabbitMQ message headers on every outbound internal message.
- **FR-008**: The API Gateway MUST generate and propagate a `correlationId` on every request forwarded to `auth-service`.
- **FR-009**: The system MUST include a `LoginForm` component in `packages/ui` with Storybook stories documenting at minimum Default, Loading, Error, and PendingApproval states.
- **FR-009a**: The system MUST include a `RegisterForm` component in `packages/ui` with Storybook stories documenting at minimum Default, Loading, Error, and Success (awaiting-approval confirmation) states.
- **FR-010**: The `apps/web` application MUST implement a `/login` page and a `/register` page. `/login` calls the Apollo `login` mutation, relies on server-set `HttpOnly` secure cookies for session storage, and redirects to `/dashboard` on success. `/register` calls the `register` mutation and shows an "awaiting approval" confirmation screen on success.
- **FR-011**: All password storage MUST use bcrypt hashing; plaintext passwords MUST never be persisted.
- **FR-012**: The mutations `createUser`, `createRole`, `approveUser`, `rejectUser`, and `deactivateUser` MUST be guarded at the API Gateway layer by validating that the caller's JWT contains the `ADMIN` role. Any caller without the `ADMIN` role MUST receive a `FORBIDDEN` error.
- **FR-013**: `LoginForm` stories MUST document and demonstrate interactive states required for production use: default, hover, focus-visible, disabled, loading, error, and pending-approval.
- **FR-013a**: `RegisterForm` stories MUST document and demonstrate interactive states: default, hover, focus-visible, disabled, loading, error, and success (awaiting-approval confirmation).
- **FR-014**: The login experience (`LoginForm` + `/login` page) MUST use shared design tokens from the existing UI system; hardcoded ad-hoc color/spacing values are not permitted in component APIs.
- **FR-015**: The login experience MUST support full keyboard navigation and visible focus states for all interactive controls.
- **FR-016**: The login experience MUST use semantic HTML form controls first; ARIA attributes are only added when native semantics are insufficient.
- **FR-017**: The system MUST include a `TopBar` component in `packages/ui` with Storybook stories documenting at minimum Default, Loading (skeleton user name), and Collapsed (mobile) states.
- **FR-018**: `TopBar` MUST accept a `user` prop (containing at least `firstName` or `username`) and a `onLogout` callback; it MUST display the user's name and a "Logout" action.
- **FR-019**: The system MUST include a `Sidebar` component in `packages/ui` with Storybook stories documenting at minimum Expanded, Collapsed, Active-Link, and Empty states.
- **FR-020**: `Sidebar` MUST accept a data-driven `navItems` prop (array of `{ label, icon, href, active? }`) so navigation links can be extended without modifying component internals.
- **FR-021**: The system MUST include a `DashboardLayout` component in `packages/ui` that composes `TopBar` + `Sidebar` + a content slot (`children`), with Storybook stories for Default and Sidebar-Collapsed states.
- **FR-022**: The `apps/web` application MUST implement a `/dashboard` route that uses `DashboardLayout`, fetches user identity via an authenticated `me` query, passes it to `TopBar`, and redirects unauthenticated visitors to `/login`.
- **FR-023**: The "Logout" action on the `/dashboard` page MUST clear session cookies (server-assisted logout) and redirect the user to `/login`.
- **FR-024**: All new layout components (`TopBar`, `Sidebar`, `DashboardLayout`) MUST use shared design tokens from the existing UI system; hardcoded ad-hoc color/spacing values are not permitted.
- **FR-025**: All new layout components MUST support full keyboard navigation and visible focus states for all interactive controls (links, buttons, menu toggles).
- **FR-026**: `Sidebar` MUST be collapsible via a toggle control and MUST persist its collapsed/expanded state across page navigations within the same session.
- **FR-027**: The `auth-service` Prisma project MUST include a seed script (`prisma/seed.ts`) that creates the initial ADMIN user with credentials from environment variables. The script MUST be idempotent (skip if admin already exists) and MUST hash the password via bcrypt before persisting.
- **FR-028**: The system MUST provide a `RefreshToken` use case in `auth-service` that validates a refresh token, issues a new access token + rotated refresh token pair, and invalidates the consumed refresh token. Replayed (already-consumed) refresh tokens MUST trigger revocation of the entire token family.
- **FR-029**: The API Gateway MUST expose a `refreshToken` GraphQL mutation that reads the refresh token from an HttpOnly cookie (no refresh-token argument) and returns a new access token + rotated refresh token pair. This mutation does NOT require a valid access token in the Authorization header.
- **FR-030**: `auth-service` MUST persist refresh tokens (or their hashes) in PostgreSQL with an associated `userId`, `familyId`, `expiresAt`, and `isRevoked` flag to support rotation and revocation.
- **FR-031**: The Prisma seed script MUST create system roles `ADMIN` and `USER` with `isSystem: true`. These roles cannot be deleted or renamed; any attempt to do so MUST return `{ code: "SYSTEM_ROLE_PROTECTED" }`.
- **FR-032**: The system MUST provide a `DeleteRole` use case in `auth-service` that deletes a custom role only if `isSystem` is `false` AND no active users are currently assigned to it. If users are assigned, return `{ code: "ROLE_IN_USE" }`.
- **FR-033**: The system MUST provide a `DeactivateUser` use case in `auth-service` that sets `isActive: false` on a User entity and immediately revokes all active refresh tokens for that user. This use case is admin-only.
- **FR-034**: `auth-service` MUST expose a `DeactivateUser` entry point via RabbitMQ `@MessagePattern` (`user.deactivate`). The API Gateway MUST expose a `deactivateUser` GraphQL mutation guarded by the `ADMIN` role.
- **FR-035**: The `Login` use case MUST check the `passwordChangedAt` field on the User entity. If the password is older than 90 days, the login response MUST include `passwordExpired: true` and the issued access token MUST carry a `passwordExpired` claim.
- **FR-036**: The system MUST provide a `ChangePassword` use case in `auth-service` that validates the current password, enforces complexity rules on the new password, hashes it via bcrypt, updates the User entity, sets `passwordChangedAt` to the current timestamp, and revokes all existing refresh tokens for that user (forcing re-login with fresh tokens).
- **FR-037**: `auth-service` MUST expose a `ChangePassword` entry point via RabbitMQ `@MessagePattern` (`auth.change-password`). The API Gateway MUST expose a `changePassword` GraphQL mutation accessible to any authenticated user (including those with `passwordExpired` tokens).
- **FR-038**: The API Gateway MUST block all mutations/queries (except `changePassword` and `refreshToken`) for users whose access token carries the `passwordExpired` claim, returning `{ code: "PASSWORD_CHANGE_REQUIRED" }`.
- **FR-039**: The system MUST persist a `SystemConfig` record in PostgreSQL with a `registrationApprovalRequired` key (boolean, default `true`). The Prisma seed script MUST create this record if it does not already exist.
- **FR-040**: The system MUST provide a `GetSystemConfig` query and an `UpdateSystemConfig` use case in `auth-service` that allows administrators to read and update the `registrationApprovalRequired` flag at runtime. The API Gateway MUST expose a `systemConfig` GraphQL query (admin-only) and an `updateSystemConfig` mutation (admin-only).
- **FR-041**: `auth-service` MUST expose `config.get` and `config.update` RabbitMQ `@MessagePattern` entries for system config operations. The `RegisterUser` use case MUST read `registrationApprovalRequired` from the `SystemConfig` record at the time of each registration request.
- **FR-042**: Cookie-based authentication flows MUST use `SameSite` cookies plus double-submit CSRF protection. For each state-changing operation, the client MUST send `X-CSRF-Token` and the gateway MUST verify it matches the CSRF cookie value; mismatches MUST be rejected with `FORBIDDEN`.
- **FR-043**: The system MUST provide a `Logout` use case in `auth-service` and expose it via `auth.logout`; the API Gateway `logout` mutation MUST clear/expire session cookies and revoke the caller's active refresh tokens.

### Non-Functional Requirements

- **NFR-001**: The `Login` and `RegisterUser` use case unit tests MUST run entirely in memory using mocked repositories — no real PostgreSQL connection.
- **NFR-002**: All services MUST emit structured JSON logs via Pino including `correlationId` on every log line.
- **NFR-003**: End-to-end login flow (client → gateway → auth-service → gateway → client) MUST complete in under 500ms under normal operating conditions.
- **NFR-004**: 100% Strict TypeScript; the `any` type is strictly forbidden throughout the IAM implementation.
- **NFR-005**: Application layer (Use Cases) for `auth-service` MUST achieve at least 90% unit test coverage.
- **NFR-006**: Login UI accessibility MUST meet WCAG 2.1 AA contrast requirements for text and interactive states.
- **NFR-007**: Login UI interactions MUST respect reduced-motion user preferences.
- **NFR-008**: Dashboard layout components (`TopBar`, `Sidebar`, `DashboardLayout`) MUST meet WCAG 2.1 AA contrast requirements and respect reduced-motion preferences, consistent with login UI accessibility standards.

### Key Entities

- **User**: Represents a platform identity. Fields: `id`, `username`, `email`, `password` (bcrypt hash), `firstName`, `lastName`, `status` (`PENDING_APPROVAL` | `ACTIVE` | `DEACTIVATED`), `roleId`, `passwordChangedAt`.
- **AccountStatus**: Enum with values `PENDING_APPROVAL` (self-registered, awaiting admin approval), `ACTIVE` (approved or directly created by admin, can log in), `DEACTIVATED` (disabled by admin, cannot log in).
- **Role**: Represents an access level. Fields: `id`, `name` (e.g., `ADMIN`, `USER`, `MANAGER`), `description`, `isSystem` (boolean — `true` for seeded system roles that cannot be deleted or renamed; `false` for custom roles).
- **JWT (Access Token)**: A short-lived signed token (15–30 min TTL) issued by `auth-service` upon successful login or token refresh. Decoded only at the API Gateway; contains `userId` and `role` claims.
- **RefreshToken**: A long-lived token (~7 days TTL) issued alongside the access token. Single-use with rotation — each refresh produces a new pair. Stored server-side in PostgreSQL with `userId`, `familyId`, `expiresAt`, and `isRevoked` fields for revocation support.
- **RequestContext**: Carries `correlationId`, `userId`, and `role` across RabbitMQ message boundaries (defined in `packages/types`).
- **LoginForm**: A reusable UI component in `packages/ui` wrapping the credential input fields and submit handling. Supports a `PendingApproval` state.
- **RegisterForm**: A reusable UI component in `packages/ui` for new user self-registration. Supports Default, Loading, Error, and Success (awaiting-approval confirmation) states.
- **TopBar**: A reusable top navigation bar in `packages/ui` displaying the authenticated user's name and a logout action. Accepts `user` and `onLogout` props.
- **Sidebar**: A reusable collapsible side navigation in `packages/ui`. Accepts a data-driven `navItems` array. Supports Expanded, Collapsed, Active-Link, and Empty states.
- **DashboardLayout**: A composite layout component in `packages/ui` that composes `TopBar` + `Sidebar` + a `children` content slot. Used by `apps/web` as the authenticated page shell.
- **SystemConfig**: A key-value store in PostgreSQL for system-level settings. Phase 1 contains one record: `registrationApprovalRequired` (boolean, default `true`). Managed by the `GetSystemConfig` / `UpdateSystemConfig` use cases and the `systemConfig` / `updateSystemConfig` GraphQL operations.
- **RejectedUserAudit**: An anonymized audit record created when `rejectUser` is executed. Contains no direct PII and preserves rejection traceability for compliance/audit needs.
- **NavItem**: A data shape `{ label: string; icon: string; href: string; active?: boolean }` used to drive `Sidebar` link rendering.

## Success Criteria _(mandatory)_

### Measurable Outcomes

- **SC-001**: A `login` GraphQL mutation with correct credentials for an `ACTIVE` user returns a signed JWT in under 500ms end-to-end. A `PENDING_APPROVAL` user receives `ACCOUNT_PENDING_APPROVAL`. A `DEACTIVATED` user receives `ACCOUNT_DISABLED`.
- **SC-002a**: When `registrationApprovalRequired` is `true` (default): a `register` mutation with valid fields creates a user with `status: PENDING_APPROVAL` and `role: USER`. The registrant cannot log in immediately. An admin calling `approveUser` on that user transitions `status` to `ACTIVE`, after which the user can log in successfully.
- **SC-002a-bypass**: When `registrationApprovalRequired` is `false`: a `register` mutation with valid fields creates a user with `status: ACTIVE` and `role: USER`. The registrant can log in immediately without any admin action.
- **SC-002b**: An admin calling `rejectUser` on a `PENDING_APPROVAL` user permanently deletes account PII and stores an anonymized rejection audit record; subsequent login attempts return `INVALID_CREDENTIALS`.
- **SC-002**: A `createUser` GraphQL mutation called with an ADMIN-role JWT persists a new user with `status: ACTIVE`, a bcrypt-hashed password, and the specified role. A call without a valid ADMIN JWT is rejected with `FORBIDDEN`.
- **SC-003**: A `createRole` mutation succeeds when called by an ADMIN-role JWT and is rejected with `FORBIDDEN` when called by a USER-role JWT.
- **SC-004**: RabbitMQ message inspection confirms `userId` and `role` headers are present on every message dispatched from the gateway.
- **SC-005**: Unit test coverage for all four `auth-service` use cases (`Login`, `RegisterUser`, `CreateRole`, `AssignRole`) is at least 90%, all mocked.
- **SC-006**: `LoginForm` is viewable in Storybook with at least four states (Default, Loading, Error, PendingApproval). `RegisterForm` is viewable in Storybook with at least four states (Default, Loading, Error, Success/AwaitingApproval).
- **SC-007**: The `/login` page in `apps/web` receives valid `HttpOnly` secure session cookies from the server and redirects to `/dashboard` after a successful mutation. The `/register` page calls the `register` mutation and shows an "awaiting approval" confirmation screen on success.
- **SC-008**: 100% of `auth-service` logs during a login request include the `correlationId` matching the originating gateway request.
- **SC-009**: Storybook documentation for `LoginForm` includes all required states (default, hover, focus-visible, disabled, loading, error), and each state is interactively previewable.
- **SC-010**: Keyboard-only users can complete the full login flow (field entry, submit, error acknowledgement) without using a mouse.
- **SC-011**: `TopBar` is viewable in Storybook with at least three states (Default, Loading, Collapsed) and displays the user name and logout action.
- **SC-012**: `Sidebar` is viewable in Storybook with at least four states (Expanded, Collapsed, Active-Link, Empty) and renders navigation links from a data-driven prop.
- **SC-013**: `DashboardLayout` is viewable in Storybook composing `TopBar` + `Sidebar` + content slot in at least two states (Default, Sidebar-Collapsed).
- **SC-014**: An authenticated user on `/dashboard` sees their display name in the `TopBar` and can log out, which invalidates/clears session cookies and redirects to `/login`.
- **SC-015**: An unauthenticated visitor to `/dashboard` is automatically redirected to `/login`.
- **SC-016**: Keyboard-only users can navigate all Sidebar links and trigger Logout from the TopBar without using a mouse.
- **SC-017**: Running `prisma db seed` on a fresh database creates exactly one ADMIN user with a bcrypt-hashed password; running it again on the same database produces no duplicate and no error.
- **SC-018**: A `login` mutation establishes both access and refresh session cookies (verifiable, short-lived access + long-lived refresh). Calling `refreshToken` before expiry (cookie-only, no token input) returns a new access token + rotated refresh token, and the original refresh token becomes invalid. Replaying the consumed refresh token returns an error and revokes the token family.
- **SC-019**: System roles (`ADMIN`, `USER`) exist after seed and have `isSystem: true`. Attempting to delete or rename them returns `SYSTEM_ROLE_PROTECTED`. A custom role with `isSystem: false` can be deleted when no users are assigned to it; attempting to delete a custom role with assigned users returns `ROLE_IN_USE`.
- **SC-020**: Calling `createUser` with a password shorter than 8 characters, or missing an uppercase letter, lowercase letter, or digit, returns `WEAK_PASSWORD` and no user is created. A password meeting all rules (e.g., `Admin123`) is accepted and hashed.
- **SC-021**: Calling `deactivateUser` as an ADMIN sets the target user's `status` to `DEACTIVATED` and revokes all their refresh tokens. The deactivated user's next `refreshToken` call returns `ACCOUNT_DISABLED`, and a subsequent `login` attempt also returns `ACCOUNT_DISABLED`.
- **SC-022**: A user whose password was last changed >90 days ago receives `passwordExpired: true` on login. All mutations/queries except `changePassword` and `refreshToken` return `PASSWORD_CHANGE_REQUIRED` until the password is updated. After calling `changePassword` with valid current + new password, `passwordChangedAt` is updated, all old refresh tokens are revoked, and the user can log in normally.
- **SC-023**: Calling `changePassword` with an incorrect current password returns an error and does not update the password. Calling it with a new password that fails complexity rules (min 8 chars, 1 uppercase, 1 lowercase, 1 digit) returns `WEAK_PASSWORD`.
- **SC-024**: An admin calling `updateSystemConfig` with `registrationApprovalRequired: false` causes the next `register` call to produce an `ACTIVE` user directly. Toggling back to `true` causes subsequent registrations to produce `PENDING_APPROVAL` users again. Existing `PENDING_APPROVAL` users are unaffected by either toggle.
- **SC-025**: Calling authenticated `logout` clears/expires the session cookies and revokes the caller's active refresh tokens. Any subsequent `refreshToken` attempt from the old session fails with an auth error and requires re-login.
