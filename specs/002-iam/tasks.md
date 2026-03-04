# Tasks: Phase 1 — Identity & Access Management (IAM)

**Input**: Design documents from `/specs/002-iam/`  
**Prerequisites**: `plan.md` (required), `spec.md` (required), `research.md`, `data-model.md`, `contracts/`, `quickstart.md`

**Tests**: Included (required by spec: NFR-001, NFR-005, SC-005 and story-level independent tests).

**Organization**: Tasks are grouped by user story so each story is independently implementable and testable.

## Format: `[ID] [P?] [Story?] Description`

- **[P]** = parallelizable task (different files, no unmet dependency)
- **[Story]** = user story label (`[US1]` ... `[US7]`) for story phases only
- Every task includes an explicit file path

---

## Phase 1: Setup (Shared Infrastructure)

**Purpose**: Prepare workspace dependencies, shared contracts, and baseline config.

- [x] T001 Align root workspace scripts for IAM validation in package.json
- [x] T002 [P] Add/verify IAM shared auth DTO exports in packages/types/src/auth.ts
- [x] T003 [P] Add/verify IAM shared IAM DTO exports in packages/types/src/iam.ts
- [x] T004 [P] Add/verify IAM error codes in packages/types/src/errors.ts
- [x] T005 [P] Add/verify RMQ pattern constants (`auth.logout` included) in packages/types/src/patterns.ts
- [x] T006 Export all new shared types from packages/types/src/index.ts

---

## Phase 2: Foundational (Blocking Prerequisites)

**Purpose**: Core schema, repositories, guards, and transport infrastructure required by all stories.

**⚠️ CRITICAL**: No user story work starts before this phase is complete.

- [x] T007 Extend IAM schema models/enums (`User`, `Role`, `RefreshToken`, `SystemConfig`, `RejectedUserAudit`) in apps/auth-service/prisma/schema.prisma
- [x] T008 Create and apply IAM migration in apps/auth-service/prisma/migrations/
- [x] T009 Implement idempotent seed for ADMIN/USER roles, bootstrap admin, and system config in apps/auth-service/prisma/seed.ts
- [x] T010 [P] Add domain entity for `Role` in apps/auth-service/src/domain/entities/role.entity.ts
- [x] T011 [P] Add domain entity for `RefreshToken` in apps/auth-service/src/domain/entities/refresh-token.entity.ts
- [x] T012 [P] Add domain entity for `SystemConfig` in apps/auth-service/src/domain/entities/system-config.entity.ts
- [x] T013 [P] Add domain entity for `RejectedUserAudit` in apps/auth-service/src/domain/entities/rejected-user-audit.entity.ts
- [x] T014 Update domain entity for `User` status/password fields in apps/auth-service/src/domain/entities/user.entity.ts
- [x] T015 [P] Create `RoleRepository` contract in apps/auth-service/src/domain/repositories/role.repository.ts
- [x] T016 [P] Create `RefreshTokenRepository` contract in apps/auth-service/src/domain/repositories/refresh-token.repository.ts
- [x] T017 [P] Create `SystemConfigRepository` contract in apps/auth-service/src/domain/repositories/system-config.repository.ts
- [x] T018 [P] Create `RejectedUserAuditRepository` contract in apps/auth-service/src/domain/repositories/rejected-user-audit.repository.ts
- [x] T019 Update `UserRepository` contract with IAM methods in apps/auth-service/src/domain/repositories/user.repository.ts
- [x] T020 [P] Implement Prisma role repository in apps/auth-service/src/infrastructure/repositories/prisma-role.repository.ts
- [x] T021 [P] Implement Prisma refresh-token repository in apps/auth-service/src/infrastructure/repositories/prisma-refresh-token.repository.ts
- [x] T022 [P] Implement Prisma system-config repository in apps/auth-service/src/infrastructure/repositories/prisma-system-config.repository.ts
- [x] T023 [P] Implement Prisma rejected-user-audit repository in apps/auth-service/src/infrastructure/repositories/prisma-rejected-user-audit.repository.ts
- [x] T024 Update Prisma user repository for new lifecycle methods in apps/auth-service/src/infrastructure/repositories/prisma-user.repository.ts
- [x] T025 Add password complexity validator utility in apps/auth-service/src/application/utils/password-validator.ts
- [x] T026 Configure JWT module and env-driven auth config in apps/auth-service/src/auth.module.ts
- [x] T027 Extend gateway JWT strategy payload (`role`, `passwordExpired`) in apps/api-gateway/src/guards/jwt.strategy.ts
- [x] T028 [P] Implement `@Roles` decorator and `RolesGuard` in apps/api-gateway/src/guards/roles.guard.ts
- [x] T029 [P] Implement `@AllowExpiredPassword` decorator and `PasswordExpiredGuard` in apps/api-gateway/src/guards/password-expired.guard.ts
- [x] T030 Inject `userId`, `role`, `correlationId` RMQ headers in gateway client layer at apps/api-gateway/src/common/rmq/
- [x] T031 Register global guards and middleware ordering in apps/api-gateway/src/app.module.ts

**Checkpoint**: Foundation complete; user stories can proceed.

---

## Phase 3: User Story 1 — Secure User Login (Priority: P1) 🎯 MVP

**Goal**: Deliver secure login + refresh rotation + password-expiry enforcement.

**Independent Test**: `login` mutation returns expected token response/errors; login/refresh/change-password use cases pass mocked unit tests.

### Tests for User Story 1

- [x] T032 [P] [US1] Add unit tests for `LoginUseCase` scenarios in apps/auth-service/src/application/use-cases/__tests__/login.use-case.spec.ts
- [x] T033 [P] [US1] Add unit tests for `RefreshTokenUseCase` rotation/replay in apps/auth-service/src/application/use-cases/__tests__/refresh-token.use-case.spec.ts
- [x] T034 [P] [US1] Add unit tests for `ChangePasswordUseCase` in apps/auth-service/src/application/use-cases/__tests__/change-password.use-case.spec.ts
- [x] T035 [P] [US1] Add gateway resolver tests for `login`/`refreshToken`/`changePassword` in apps/api-gateway/src/resolvers/__tests__/auth.resolver.spec.ts

### Implementation for User Story 1

- [x] T036 [US1] Implement `LoginUseCase` in apps/auth-service/src/application/use-cases/login.use-case.ts
- [x] T037 [US1] Implement `RefreshTokenUseCase` in apps/auth-service/src/application/use-cases/refresh-token.use-case.ts
- [x] T038 [US1] Implement `ChangePasswordUseCase` in apps/auth-service/src/application/use-cases/change-password.use-case.ts
- [x] T039 [US1] Add RMQ handlers for `auth.login`, `auth.refresh-token`, `auth.change-password` in apps/auth-service/src/presentation/controllers/auth.controller.ts
- [x] T040 [US1] Add GraphQL mutations `login`, `refreshToken`, `changePassword` in apps/api-gateway/src/resolvers/auth.resolver.ts
- [x] T041 [US1] Wire use case providers and controller bindings in apps/auth-service/src/auth.module.ts

**Checkpoint**: US1 is independently functional and testable.

---

## Phase 4: User Story 2 — Public Self-Registration (Priority: P1)

**Goal**: Public registration with runtime config-driven approval behavior.

**Independent Test**: `register` mutation creates expected user status/role and returns expected errors with mocked unit tests.

### Tests for User Story 2

- [x] T042 [P] [US2] Add unit tests for `RegisterUserUseCase` in apps/auth-service/src/application/use-cases/__tests__/register-user.use-case.spec.ts
- [x] T043 [P] [US2] Add unit tests for `GetSystemConfigUseCase` in apps/auth-service/src/application/use-cases/__tests__/get-system-config.use-case.spec.ts
- [x] T044 [P] [US2] Add unit tests for `UpdateSystemConfigUseCase` in apps/auth-service/src/application/use-cases/__tests__/update-system-config.use-case.spec.ts
- [x] T045 [P] [US2] Add gateway resolver tests for `register`/`systemConfig`/`updateSystemConfig` in apps/api-gateway/src/resolvers/__tests__/config-auth.resolver.spec.ts

### Implementation for User Story 2

- [x] T046 [US2] Implement `RegisterUserUseCase` with config-aware status assignment in apps/auth-service/src/application/use-cases/register-user.use-case.ts
- [x] T047 [P] [US2] Implement `GetSystemConfigUseCase` in apps/auth-service/src/application/use-cases/get-system-config.use-case.ts
- [x] T048 [P] [US2] Implement `UpdateSystemConfigUseCase` in apps/auth-service/src/application/use-cases/update-system-config.use-case.ts
- [x] T049 [US2] Add RMQ handler `auth.register` in apps/auth-service/src/presentation/controllers/auth.controller.ts
- [x] T050 [US2] Add RMQ handlers `config.get`/`config.update` in apps/auth-service/src/presentation/controllers/config.controller.ts
- [x] T051 [US2] Add GraphQL mutation `register` in apps/api-gateway/src/resolvers/auth.resolver.ts
- [x] T052 [US2] Add GraphQL query/mutation `systemConfig`/`updateSystemConfig` in apps/api-gateway/src/resolvers/config.resolver.ts

**Checkpoint**: US2 is independently functional and testable.

---

## Phase 5: User Story 3 — Admin User Management (Priority: P1)

**Goal**: Admin create/approve/reject/deactivate user lifecycle with revocation and audit behavior.

**Independent Test**: `approveUser` transitions pending user to active; reject hard-deletes PII + writes anonymized audit; admin guards enforced.

### Tests for User Story 3

- [x] T053 [P] [US3] Add unit tests for `CreateUserUseCase` in apps/auth-service/src/application/use-cases/__tests__/create-user.use-case.spec.ts
- [x] T054 [P] [US3] Add unit tests for `ApproveUserUseCase` in apps/auth-service/src/application/use-cases/__tests__/approve-user.use-case.spec.ts
- [x] T055 [P] [US3] Add unit tests for `RejectUserUseCase` (including audit write) in apps/auth-service/src/application/use-cases/__tests__/reject-user.use-case.spec.ts
- [x] T056 [P] [US3] Add unit tests for `DeactivateUserUseCase` in apps/auth-service/src/application/use-cases/__tests__/deactivate-user.use-case.spec.ts
- [x] T057 [P] [US3] Add gateway RBAC tests for admin-only user mutations in apps/api-gateway/src/resolvers/__tests__/user.resolver.spec.ts

### Implementation for User Story 3

- [x] T058 [US3] Implement `CreateUserUseCase` in apps/auth-service/src/application/use-cases/create-user.use-case.ts
- [x] T059 [US3] Implement `ApproveUserUseCase` in apps/auth-service/src/application/use-cases/approve-user.use-case.ts
- [x] T060 [US3] Implement `RejectUserUseCase` (hard-delete + anonymized audit) in apps/auth-service/src/application/use-cases/reject-user.use-case.ts
- [x] T061 [US3] Implement `DeactivateUserUseCase` in apps/auth-service/src/application/use-cases/deactivate-user.use-case.ts
- [x] T062 [US3] Add RMQ handlers `user.create`/`user.approve`/`user.reject`/`user.deactivate` in apps/auth-service/src/presentation/controllers/user.controller.ts
- [x] T063 [US3] Add GraphQL mutations `createUser`/`approveUser`/`rejectUser`/`deactivateUser` in apps/api-gateway/src/resolvers/user.resolver.ts

**Checkpoint**: US3 is independently functional and testable.

---

## Phase 6: User Story 5 — Authenticated Context Propagation (Priority: P1)

**Goal**: Enforce gateway-owned identity trust with RMQ header propagation for authenticated operations.

**Independent Test**: Authenticated request shows `userId`/`role`/`correlationId` in RMQ envelope observed by auth-service consumers.

### Tests for User Story 5

- [x] T064 [P] [US5] Add integration tests for gateway RMQ header propagation in apps/api-gateway/src/common/rmq/__tests__/rmq-context.integration.spec.ts
- [x] T065 [P] [US5] Add auth-service controller context extraction tests in apps/auth-service/src/presentation/controllers/__tests__/context-headers.spec.ts

### Implementation for User Story 5

- [x] T066 [US5] Harden gateway RMQ publish pipeline for consistent header injection in apps/api-gateway/src/common/rmq/
- [x] T067 [US5] Normalize auth-service message context reader utilities in apps/auth-service/src/presentation/controllers/

**Checkpoint**: US5 is independently functional and testable.

---

## Phase 7: User Story 6 — Login UI (Priority: P1)

**Goal**: Storybook-first Login/Register UI and web pages with secure cookie auth flow.

**Independent Test**: Storybook renders required LoginForm states; `/login` executes mutation and redirects; `/register` shows approval confirmation.

### Tests for User Story 6

- [x] T068 [P] [US6] Add LoginForm Storybook interaction/a11y stories in packages/ui/src/components/LoginForm.stories.tsx
- [x] T069 [P] [US6] Add RegisterForm Storybook interaction/a11y stories in packages/ui/src/components/RegisterForm.stories.tsx
- [x] T070 [P] [US6] Add web auth route tests (`/api/auth/login`, `/api/auth/refresh`) in apps/web/src/app/api/auth/__tests__/auth-routes.spec.ts
- [x] T071 [P] [US6] Add page-level tests for `/login` and `/register` in apps/web/src/app/__tests__/auth-pages.spec.tsx

### Implementation for User Story 6

- [x] T072 [US6] Implement `LoginForm` component in packages/ui/src/components/LoginForm.tsx
- [x] T073 [US6] Implement `RegisterForm` component in packages/ui/src/components/RegisterForm.tsx
- [x] T074 [US6] Export Login/Register UI components in packages/ui/src/index.ts
- [x] T075 [US6] Implement BFF login route with secure cookie set in apps/web/src/app/api/auth/login/route.ts
- [x] T076 [US6] Implement BFF refresh route (cookie-only transport) in apps/web/src/app/api/auth/refresh/route.ts
- [x] T077 [US6] Implement `/login` page integration in apps/web/src/app/login/page.tsx
- [x] T078 [US6] Implement `/register` page integration in apps/web/src/app/register/page.tsx
- [x] T079 [US6] Implement `/change-password` page and flow in apps/web/src/app/change-password/page.tsx

**Checkpoint**: US6 is independently functional and testable.

---

## Phase 8: User Story 7 — Dashboard Layout & Navigation (Priority: P1)

**Goal**: Storybook-first dashboard shell with TopBar/Sidebar/Layout and authenticated route behavior.

**Independent Test**: Storybook renders TopBar/Sidebar/DashboardLayout states; `/dashboard` enforces auth redirect, displays user identity, supports logout + nav active state.

### Tests for User Story 7

- [x] T080 [P] [US7] Add TopBar story and interaction tests in packages/ui/src/components/TopBar.stories.tsx
- [x] T081 [P] [US7] Add Sidebar story and interaction tests in packages/ui/src/components/Sidebar.stories.tsx
- [x] T082 [P] [US7] Add DashboardLayout story tests in packages/ui/src/components/DashboardLayout.stories.tsx
- [x] T083 [P] [US7] Add dashboard page auth/logout/nav tests in apps/web/src/app/__tests__/dashboard-page.spec.tsx

### Implementation for User Story 7

- [x] T084 [US7] Implement `TopBar` component in packages/ui/src/components/TopBar.tsx
- [x] T085 [US7] Implement `Sidebar` component with session-persisted collapse in packages/ui/src/components/Sidebar.tsx
- [x] T086 [US7] Implement `DashboardLayout` composition component in packages/ui/src/components/DashboardLayout.tsx
- [x] T087 [US7] Export dashboard UI components in packages/ui/src/index.ts
- [x] T088 [US7] Implement `LogoutUseCase` to revoke caller session tokens in apps/auth-service/src/application/use-cases/logout.use-case.ts
- [x] T089 [US7] Add RMQ handler `auth.logout` in apps/auth-service/src/presentation/controllers/auth.controller.ts
- [x] T090 [US7] Add GraphQL mutation `logout` in apps/api-gateway/src/resolvers/auth.resolver.ts
- [x] T091 [US7] Implement BFF logout route in apps/web/src/app/api/auth/logout/route.ts
- [x] T092 [US7] Implement auth redirect middleware in apps/web/src/middleware.ts
- [x] T093 [US7] Implement `/dashboard` page with `me` query, nav state, and logout flow in apps/web/src/app/dashboard/page.tsx

**Checkpoint**: US7 is independently functional and testable.

---

## Phase 9: User Story 4 — Role Management (Priority: P2)

**Goal**: Admin role create/assign/delete with system-role protection and in-use checks.

**Independent Test**: `createRole` persists unique role; `AssignRole` updates user role; `deleteRole` blocks system/in-use roles.

### Tests for User Story 4

- [x] T094 [P] [US4] Add unit tests for `CreateRoleUseCase` in apps/auth-service/src/application/use-cases/__tests__/create-role.use-case.spec.ts
- [x] T095 [P] [US4] Add unit tests for `AssignRoleUseCase` in apps/auth-service/src/application/use-cases/__tests__/assign-role.use-case.spec.ts
- [x] T096 [P] [US4] Add unit tests for `DeleteRoleUseCase` in apps/auth-service/src/application/use-cases/__tests__/delete-role.use-case.spec.ts
- [x] T097 [P] [US4] Add gateway resolver RBAC tests for role operations in apps/api-gateway/src/resolvers/__tests__/role.resolver.spec.ts

### Implementation for User Story 4

- [x] T098 [US4] Implement `CreateRoleUseCase` in apps/auth-service/src/application/use-cases/create-role.use-case.ts
- [x] T099 [US4] Implement `AssignRoleUseCase` in apps/auth-service/src/application/use-cases/assign-role.use-case.ts
- [x] T100 [US4] Implement `DeleteRoleUseCase` in apps/auth-service/src/application/use-cases/delete-role.use-case.ts
- [x] T101 [US4] Add RMQ handlers `role.create`/`role.assign`/`role.delete` in apps/auth-service/src/presentation/controllers/role.controller.ts
- [x] T102 [US4] Add GraphQL mutations `createRole`/`deleteRole` in apps/api-gateway/src/resolvers/role.resolver.ts

**Checkpoint**: US4 is independently functional and testable.

---

## Phase 10: Polish & Cross-Cutting Concerns

**Purpose**: Final hardening and end-to-end validation across all stories.

- [x] T103 [P] Add `logout` mutation coverage and CSRF mismatch tests in apps/api-gateway/src/resolvers/__tests__/auth-security.spec.ts
- [x] T104 [P] Add `RejectedUserAudit` migration/seed safety checks in apps/auth-service/src/infrastructure/repositories/__tests__/rejected-user-audit.repository.spec.ts
- [x] T105 [P] Run and record use-case coverage >=90% for application layer in apps/auth-service/jest.config.js
- [x] T106 [P] Validate structured logging + `correlationId` propagation in apps/api-gateway/src/common/logger/ and apps/auth-service/src/common/logger/
- [x] T107 [P] Validate accessibility (keyboard/focus/contrast/reduced-motion) for IAM components in packages/ui/src/components/
- [x] T108 Execute quickstart scenario verification and capture results in specs/002-iam/quickstart.md

---

## Dependencies & Execution Order

### Phase Dependencies

- **Phase 1 (Setup)**: Starts immediately
- **Phase 2 (Foundational)**: Depends on Phase 1 and blocks all stories
- **Phases 3–9 (User Stories)**: Depend on Phase 2
- **Phase 10 (Polish)**: Depends on all targeted stories

### User Story Order (Priority)

- **P1**: US1 → US2 → US3 → US5 → US6 → US7
- **P2**: US4 (after foundational; can run in parallel with late P1 UI work if staffed)

### User Story Dependencies

- **US1**: No dependency on other stories after foundational
- **US2**: No dependency on other stories after foundational
- **US3**: Depends on foundational guards/repositories only
- **US5**: Depends on foundational RMQ/auth context pipeline
- **US6**: Depends on US1+US2 API surface for login/register flows
- **US7**: Depends on US6 login/session flow and `me` query contract
- **US4**: Depends on foundational role/user repositories and admin guard

### Within Each Story

- Tests first (must fail before implementation)
- Use cases before transport adapters
- RMQ controller handlers before gateway resolver integration
- Storybook components before web page composition

---

## Parallel Execution Examples

### US1

- T032, T033, T034, T035 can run in parallel
- T036, T037, T038 can run in parallel after tests exist

### US2

- T042, T043, T044, T045 can run in parallel
- T047 and T048 can run in parallel

### US3

- T053, T054, T055, T056, T057 can run in parallel
- T058, T059, T060, T061 can run in parallel

### US5

- T064 and T065 can run in parallel

### US6

- T068, T069, T070, T071 can run in parallel
- T072 and T073 can run in parallel
- T075 and T076 can run in parallel

### US7

- T080, T081, T082, T083 can run in parallel
- T084, T085, T086 can run in parallel
- T088, T089, T090 can run in parallel

### US4

- T094, T095, T096, T097 can run in parallel
- T098, T099, T100 can run in parallel

---

## Implementation Strategy

### MVP First (Recommended)

1. Complete Phase 1 + Phase 2
2. Deliver US1 (core login/refresh/change-password)
3. Deliver US2 (registration + config)
4. Deliver US3 (admin user lifecycle)
5. Validate and demo before UI-heavy stories

### Incremental Delivery

1. Backend auth slice: US1 + US2 + US3 + US5
2. Frontend auth slice: US6
3. Dashboard shell: US7
4. RBAC management extension: US4
5. Final hardening: Phase 10

### Format Validation

All tasks in this file use the required checklist pattern:

- `- [ ]` checkbox prefix
- Sequential IDs `T001` ... `T108`
- `[P]` marker only where parallelizable
- `[US#]` labels on user-story tasks only
- Explicit file path in every task description
