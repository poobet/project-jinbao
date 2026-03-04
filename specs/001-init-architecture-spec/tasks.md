# Tasks: Initial Architecture Setup

**Input**: Design documents from `/specs/001-init-architecture-spec/`
**Prerequisites**: plan.md, spec.md, research.md, data-model.md, contracts/, quickstart.md

**Tests**: Included — the constitution mandates test-driven development for application use cases (FR-010, SC-005).

**Organization**: Tasks are grouped by user story to enable independent implementation and testing of each story.

## Format: `[ID] [P?] [Story] Description`

- **[P]**: Can run in parallel (different files, no dependencies)
- **[Story]**: Which user story this task belongs to (e.g., US1, US2, US3)
- Include exact file paths in descriptions

## Phase 1: Setup (Shared Infrastructure)

**Purpose**: Initialize Turborepo monorepo and create application/package skeletons

- [x] T001 Initialize Turborepo monorepo root with package.json, turbo.json, and root tsconfig.json
- [x] T002 [P] Scaffold apps/web as a Next.js application with TypeScript strict mode
- [x] T003 [P] Scaffold apps/api-gateway as a NestJS application with Apollo GraphQL (code-first)
- [x] T004 [P] Scaffold apps/auth-service as a NestJS microservice with RabbitMQ transport
- [x] T005 [P] Scaffold apps/inventory-service as a NestJS microservice with RabbitMQ transport
- [x] T006 [P] Create packages/types with shared TypeScript interfaces package.json and tsconfig.json
- [x] T007 [P] Create packages/ui with shared UI component package.json and tsconfig.json
- [x] T008 [P] Configure workspace-wide ESLint, Prettier, and strict tsconfig (no `any`) in root configs

---

## Phase 2: Foundational (Blocking Prerequisites)

**Purpose**: Core infrastructure that MUST be complete before ANY user story can be implemented

**⚠️ CRITICAL**: No user story work can begin until this phase is complete

- [x] T009 Define shared StandardizedError interface (`code`, `message`, `correlationId`) in packages/types/src/errors.ts
- [x] T010 Define shared RequestContext interface (`correlationId`, `userId`) in packages/types/src/context.ts
- [x] T011 Define shared RabbitMQ message pattern constants in packages/types/src/patterns.ts
- [x] T012 [P] Configure Prisma ORM with PostgreSQL schema in apps/auth-service/prisma/schema.prisma
- [x] T013 [P] Configure Prisma ORM with MongoDB schema in apps/inventory-service/prisma/schema.prisma
- [x] T014 [P] Configure nestjs-pino structured JSON logger module in apps/api-gateway/src/logger/logger.module.ts
- [x] T015 [P] Configure nestjs-pino structured JSON logger module in apps/auth-service/src/logger/logger.module.ts
- [x] T016 [P] Configure nestjs-pino structured JSON logger module in apps/inventory-service/src/logger/logger.module.ts
- [x] T017 [P] Configure RabbitMQ client module in apps/api-gateway/src/rmq/rmq.module.ts
- [x] T018 [P] Configure RabbitMQ transport listener in apps/auth-service/src/main.ts
- [x] T019 [P] Configure RabbitMQ transport listener in apps/inventory-service/src/main.ts
- [x] T020 Configure Jest workspace settings in root jest.config.ts and per-app jest.config.ts files
- [x] T021 [P] Create .env.example with environment variables for all apps (gateway auth, RabbitMQ, PostgreSQL, MongoDB, log level)

**Checkpoint**: Foundation ready — user story implementation can now begin in parallel

---

## Phase 3: User Story 1 — Centralized Code Management (Priority: P1) 🎯 MVP

**Goal**: Unified monorepo structure that builds all 4 apps and 2 packages with a single command

**Independent Test**: Run `turbo build` from repository root and verify all 6 workspaces compile without errors (SC-001)

### Implementation for User Story 1

- [x] T022 [US1] Configure Turborepo pipelines (build, dev, lint, test) in turbo.json
- [x] T023 [US1] Wire workspace dependency graph so apps/web and apps/api-gateway consume packages/types
- [x] T024 [US1] Wire workspace dependency graph so apps/web consumes packages/ui
- [x] T025 [US1] Validate all 6 workspaces build from root via `turbo build` with zero errors

**Checkpoint**: Monorepo builds end-to-end — US1 independently testable

---

## Phase 4: User Story 2 — Synchronous Client Communication (Priority: P1)

**Goal**: Client sends GraphQL request to gateway, gateway authenticates, dispatches via RabbitMQ, service processes, gateway returns response

**Independent Test**: Send authenticated GraphQL mutation to gateway, verify response processed by auth-service and returned synchronously (SC-002)

### Tests for User Story 2

- [x] T026 [P] [US2] Write unit test for auth use case with mocked repository in apps/auth-service/src/application/use-cases/register-user.use-case.spec.ts
- [x] T027 [P] [US2] Write unit test for JWT auth guard in apps/api-gateway/src/guards/jwt-auth.guard.spec.ts

### Implementation for User Story 2

- [x] T028 [P] [US2] Create User entity in apps/auth-service/src/domain/entities/user.entity.ts (no framework imports)
- [x] T029 [P] [US2] Create UserRepository interface in apps/auth-service/src/domain/repositories/user-repository.interface.ts
- [x] T030 [US2] Implement RegisterUser use case in apps/auth-service/src/application/use-cases/register-user.use-case.ts
- [x] T031 [US2] Implement PrismaUserRepository adapter in apps/auth-service/src/infrastructure/repositories/prisma-user.repository.ts
- [x] T032 [US2] Create RabbitMQ controller with @MessagePattern() in apps/auth-service/src/presentation/controllers/auth.controller.ts
- [x] T033 [US2] Wire auth DI module with custom providers (interface → adapter) in apps/auth-service/src/auth.module.ts
- [x] T034 [US2] Implement JWT authentication guard in apps/api-gateway/src/guards/jwt-auth.guard.ts
- [x] T035 [US2] Implement GraphQL Auth resolver using RmqRecordBuilder to dispatch messages in apps/api-gateway/src/resolvers/auth.resolver.ts
- [x] T036 [US2] Register RabbitMQ client proxy and auth resolver in apps/api-gateway/src/gateway.module.ts
- [x] T037 [US2] Implement fail-fast 503 error filter for broker unavailability in apps/api-gateway/src/filters/rmq-exception.filter.ts
- [x] T038 [US2] Implement standardized error translation filter for service errors in apps/api-gateway/src/filters/service-error.filter.ts
- [x] T039 [US2] Implement 401 rejection for invalid/expired tokens in apps/api-gateway/src/guards/jwt-auth.guard.ts

**Checkpoint**: Full request-response cycle through gateway → RabbitMQ → auth-service — US2 independently testable

---

## Phase 5: User Story 4 — Strict Domain Isolation (Priority: P1)

**Goal**: Prove clean architecture pattern replicates across services; add lint enforcement for domain purity

**Independent Test**: Static analysis/lint confirms zero framework/infrastructure imports in domain/ directories across all services (SC-004)

### Tests for User Story 4

- [x] T040 [P] [US4] Write unit test for inventory use case with mocked repository in apps/inventory-service/src/application/use-cases/get-stock.use-case.spec.ts

### Implementation for User Story 4

- [x] T041 [P] [US4] Create StockItem entity in apps/inventory-service/src/domain/entities/stock-item.entity.ts (no framework imports)
- [x] T042 [P] [US4] Create StockRepository interface in apps/inventory-service/src/domain/repositories/stock-repository.interface.ts
- [x] T043 [US4] Implement GetStock use case in apps/inventory-service/src/application/use-cases/get-stock.use-case.ts
- [x] T044 [US4] Implement PrismaStockRepository adapter in apps/inventory-service/src/infrastructure/repositories/prisma-stock.repository.ts
- [x] T045 [US4] Create RabbitMQ controller with @MessagePattern() in apps/inventory-service/src/presentation/controllers/inventory.controller.ts
- [x] T046 [US4] Wire inventory DI module with custom providers (interface → adapter) in apps/inventory-service/src/inventory.module.ts
- [x] T047 [US4] Implement GraphQL Inventory resolver in apps/api-gateway/src/resolvers/inventory.resolver.ts
- [x] T048 [US4] Add ESLint no-restricted-imports rule for domain/ directories banning NestJS, Prisma, and RabbitMQ imports in .eslintrc.js
- [x] T049 [US4] Run lint and verify zero violations in apps/auth-service/src/domain/ and apps/inventory-service/src/domain/

**Checkpoint**: Two services with clean architecture verified by lint — US4 independently testable

---

## Phase 6: User Story 3 — End-to-End Traceability (Priority: P2)

**Goal**: Every log entry across gateway and services shares the same correlation ID for a given request

**Independent Test**: Trigger one request and verify 100% of logs contain the same correlationId (SC-003)

### Implementation for User Story 3

- [x] T050 [US3] Implement correlation ID generation middleware in apps/api-gateway/src/middleware/correlation.middleware.ts
- [x] T051 [US3] Bind correlationId to Pino logger context per request in apps/api-gateway/src/middleware/correlation.middleware.ts
- [x] T052 [US3] Pass correlationId and userId via RmqRecordBuilder headers in apps/api-gateway/src/resolvers/auth.resolver.ts
- [x] T053 [US3] Pass correlationId and userId via RmqRecordBuilder headers in apps/api-gateway/src/resolvers/inventory.resolver.ts
- [x] T054 [P] [US3] Extract correlationId from RabbitMQ headers and bind to logger context in apps/auth-service/src/presentation/interceptors/correlation.interceptor.ts
- [x] T055 [P] [US3] Extract correlationId from RabbitMQ headers and bind to logger context in apps/inventory-service/src/presentation/interceptors/correlation.interceptor.ts
- [x] T056 [US3] Register correlation interceptor globally in apps/auth-service/src/auth.module.ts
- [x] T057 [US3] Register correlation interceptor globally in apps/inventory-service/src/inventory.module.ts
- [x] T058 [US3] Verify end-to-end: one request produces logs with matching correlationId across gateway and both services

**Checkpoint**: Full distributed tracing via correlation IDs — US3 independently testable

---

## Phase 7: User Story 5 — Shared UI Documentation (Priority: P2)

**Goal**: Storybook documents reusable shared UI components from packages/ui with visual state previews

**Independent Test**: Start Storybook and verify all shared components render with at least one documented state (SC-006)

### Implementation for User Story 5

- [x] T059 [P] [US5] Configure Tailwind CSS in packages/ui/tailwind.config.ts and packages/ui/postcss.config.js
- [x] T060 [P] [US5] Configure Storybook with React/Tailwind in packages/ui/.storybook/main.ts and packages/ui/.storybook/preview.ts
- [x] T061 [US5] Create initial shared Button component in packages/ui/src/components/Button.tsx
- [x] T062 [US5] Create Storybook stories for Button (default, disabled, loading states) in packages/ui/src/components/Button.stories.tsx
- [x] T063 [US5] Verify Storybook starts and renders all component stories in packages/ui via workspace command
- [x] T064 [US5] Verify apps/web can import and use Button from packages/ui

**Checkpoint**: Storybook running with documented components — US5 independently testable

---

## Phase 8: Polish & Cross-Cutting Concerns

**Purpose**: Improvements that affect multiple user stories

- [x] T065 [P] Add README.md with monorepo setup, development, and architecture overview at repository root
- [x] T066 [P] Add Docker Compose configuration for local RabbitMQ, PostgreSQL, and MongoDB in docker-compose.yml
- [x] T067 Run quickstart.md full validation end-to-end (all 11 steps)
- [x] T068 Code cleanup: remove unused boilerplate, ensure consistent naming conventions across all apps
- [x] T069 Security review: verify input validation on GraphQL resolvers and rate-limiting configuration in apps/api-gateway/

---

## Dependencies & Execution Order

### Phase Dependencies

- **Setup (Phase 1)**: No dependencies — can start immediately
- **Foundational (Phase 2)**: Depends on Setup completion — **BLOCKS all user stories**
- **US1 (Phase 3)**: Depends on Foundational — validates the monorepo pipeline
- **US2 (Phase 4)**: Depends on Foundational — builds auth-service + gateway communication
- **US4 (Phase 5)**: Depends on Foundational — builds inventory-service + lint enforcement
- **US3 (Phase 6)**: Depends on US2 and US4 (needs resolvers + interceptors from both services)
- **US5 (Phase 7)**: Depends on Foundational only — independent of backend services
- **Polish (Phase 8)**: Depends on all desired user stories being complete

### User Story Dependencies

- **User Story 1 (P1)**: Can start after Foundational — no dependencies on other stories
- **User Story 2 (P1)**: Can start after Foundational — no dependencies on other stories
- **User Story 4 (P1)**: Can start after Foundational — no dependencies on other stories (can run in parallel with US2)
- **User Story 3 (P2)**: Depends on US2 and US4 (requires resolvers and service controllers to exist)
- **User Story 5 (P2)**: Can start after Foundational — fully independent of backend stories

### Within Each User Story

- Tests MUST be written and FAIL before implementation (test-driven mandate)
- Domain entities and interfaces before application use cases
- Application use cases before infrastructure adapters
- Infrastructure adapters before presentation controllers
- Wire DI after all layers are implemented
- Story complete before moving to next priority

### Parallel Opportunities

- All Setup tasks T002–T008 marked [P] can run in parallel
- All Foundational tasks marked [P] can run in parallel (within Phase 2)
- Once Foundational completes: US1, US2, US4, and US5 can all start in parallel
- Within US2: T026/T027 tests in parallel, T028/T029 models in parallel
- Within US4: T041/T042 models in parallel, T040 test in parallel with models
- Within US3: T054/T055 interceptors in parallel
- Within US5: T059/T060 configs in parallel

---

## Parallel Example: User Story 2

```text
# Launch tests first (parallel):
T026: Unit test for auth use case
T027: Unit test for JWT guard

# Launch domain models (parallel):
T028: Create User entity
T029: Create UserRepository interface

# Sequential application → infrastructure → presentation:
T030: Implement RegisterUser use case
T031: Implement PrismaUserRepository adapter
T032: Create RabbitMQ auth controller
T033: Wire auth DI module

# Gateway layer (sequential):
T034: JWT auth guard
T035: GraphQL Auth resolver
T036: Register RabbitMQ proxy + resolver
T037: Fail-fast 503 filter
T038: Standardized error filter
T039: 401 rejection in guard
```

---

## Implementation Strategy

### MVP First (User Story 1 Only)

1. Complete Phase 1: Setup
2. Complete Phase 2: Foundational (CRITICAL — blocks all stories)
3. Complete Phase 3: User Story 1
4. **STOP and VALIDATE**: `turbo build` succeeds for all workspaces
5. Deploy/demo if ready

### Incremental Delivery

1. Setup + Foundational → Foundation ready
2. Add US1 → build validates → MVP baseline
3. Add US2 → gateway ↔ auth-service works → request flow proven
4. Add US4 → inventory-service + lint enforcement → architecture replicable
5. Add US3 → correlation IDs → full observability
6. Add US5 → Storybook → UI documentation complete
7. Each story adds value without breaking previous stories

### Parallel Team Strategy

With multiple developers:

1. Team completes Setup + Foundational together
2. Once Foundational is done:
   - Developer A: US1 (quick) → US3
   - Developer B: US2 (auth-service + gateway)
   - Developer C: US4 (inventory-service + lint) + US5 (Storybook)
3. Stories complete and integrate independently

---

## Notes

- [P] tasks = different files, no dependencies
- [Story] label maps task to specific user story for traceability
- Each user story should be independently completable and testable
- Verify tests fail before implementing (test-driven mandate per constitution)
- Commit after each task or logical group
- Stop at any checkpoint to validate story independently
- No `console.log` — use structured logger injected via DI
- No `any` type — strict TypeScript enforced by workspace tsconfig
- Domain layers must never import NestJS, Prisma, or transport modules
