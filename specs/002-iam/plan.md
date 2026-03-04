# Implementation Plan: Phase 1 — Identity & Access Management (IAM)

**Branch**: `002-iam` | **Date**: 2026-03-03 | **Spec**: [specs/002-iam/spec.md](specs/002-iam/spec.md)
**Input**: Feature specification from `/specs/002-iam/spec.md`

## Summary

Deliver Phase 1 IAM end-to-end for monorepo apps: `auth-service` use cases over RabbitMQ, API Gateway GraphQL IAM surface, and Next.js web auth flow with Storybook-first shared UI components. The implementation enforces cookie-based session auth (`HttpOnly + Secure + SameSite`), refresh-token rotation (cookie-only refresh transport), CSRF double-submit protection, admin-governed approval workflow, and strict Constitution boundaries (gateway-only JWT trust, async service comms, strict TypeScript, structured logs with correlationId).

## Technical Context

**Language/Version**: TypeScript 5.7 (strict), Node.js >=22, NestJS 10, Next.js 15, React 19  
**Primary Dependencies**: NestJS (`@nestjs/*`), GraphQL (`@nestjs/graphql`, `@nestjs/apollo`), RabbitMQ (`@nestjs/microservices`, `amqplib`), Prisma 6, bcrypt, Pino (`nestjs-pino`), workspace packages (`@project-jinbao/types`, `@project-jinbao/ui`)  
**Storage**: PostgreSQL 16 (auth-service), RabbitMQ 3.13 broker, MongoDB 7 (inventory domain only, out of IAM scope)  
**Testing**: Jest + ts-jest (unit and coverage), mocked repositories/services for application layer  
**Target Platform**: Linux containers + local Windows dev via Docker Compose  
**Project Type**: Monorepo microservices + API Gateway + web frontend + shared packages  
**Performance Goals**: IAM login e2e under 500ms (SC-001 / NFR-003)  
**Constraints**: Internal comms async-only via RMQ, no HTTP in internal services, gateway-only JWT decode, no `any`, Pino structured logs with `correlationId`, Storybook-first for UI components  
**Scale/Scope**: One full IAM feature slice across `apps/auth-service`, `apps/api-gateway`, `apps/web`, `packages/ui`, `packages/types`, plus spec artifacts in `specs/002-iam`

## Constitution Check

_GATE: Must pass before Phase 0 research. Re-check after Phase 1 design._

- **Gate 1 — Clean Architecture isolation**: PASS. Plan keeps business rules in `application/domain`; NestJS/Prisma/RMQ adapters remain in infrastructure/presentation layers.
- **Gate 2 — Sync/Async boundary**: PASS. Client-facing access via GraphQL Gateway only; all internal IAM operations defined as RMQ `@MessagePattern`.
- **Gate 3 — Data ownership**: PASS. Auth data remains in auth-service PostgreSQL; no cross-service direct DB access.
- **Gate 4 — Identity trust model**: PASS. JWT decoded at gateway only; services trust `userId` and `role` headers.
- **Gate 5 — Observability/security standards**: PASS. Pino JSON logs with `correlationId` on all services; no `console.log`; cookie + CSRF model specified.
- **Gate 6 — TS/testing standards**: PASS. Strict TS and mocked use-case tests are explicit requirements.

### Post-Design Re-check (After Phase 1 Artifacts)

- **Status**: PASS.
- Contracts remain GraphQL (external) + RMQ (internal) with no HTTP endpoints added to internal services.
- Data model and contracts preserve gateway-only identity trust and include explicit correlation/security constraints.
- Added logout and reject-audit semantics do not violate any constitution clause.

## Project Structure

### Documentation (this feature)

```text
specs/002-iam/
├── plan.md
├── research.md
├── data-model.md
├── quickstart.md
├── contracts/
│   ├── gateway-graphql-contract.md
│   ├── internal-rmq-contract.md
│   └── ui-storybook-contract.md
└── tasks.md
```

### Source Code (repository root)

```text
apps/
├── api-gateway/
│   └── src/
│       ├── resolvers/
│       ├── guards/
│       ├── filters/
│       ├── middleware/
│       └── common/rmq/
├── auth-service/
│   ├── prisma/
│   │   ├── schema.prisma
│   │   └── seed.ts
│   └── src/
│       ├── domain/
│       ├── application/
│       ├── infrastructure/
│       └── presentation/
└── web/
    └── src/
        ├── app/
        ├── lib/
        └── middleware.ts

packages/
├── ui/
│   └── src/components/
└── types/
    └── src/
```

**Structure Decision**: Use the existing Turborepo multi-app architecture. IAM spans gateway/auth/web with shared contract and UI types in `packages/`, preserving constitution constraints and minimizing structural churn.

## Complexity Tracking

No constitution violations requiring justification.
