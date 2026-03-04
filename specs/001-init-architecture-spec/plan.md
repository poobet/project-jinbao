# Implementation Plan: Initial Architecture Setup

**Branch**: `001-init-architecture-spec` | **Date**: 2026-02-22 | **Spec**: [spec.md](./spec.md)
**Input**: Feature specification from `/specs/001-init-architecture-spec/spec.md`

## Summary

Initialize an enterprise monorepo baseline with strict clean architecture, synchronous GraphQL at the edge, asynchronous RabbitMQ between internal services, mandatory correlation-aware observability, and a shared UI package documented with Storybook.

## Technical Context

**Language/Version**: TypeScript (strict mode, no `any`), Node.js 22 LTS  
**Primary Dependencies**: Turborepo, Next.js, NestJS, Apollo GraphQL, RabbitMQ transport, Prisma ORM, Jest, Tailwind CSS, Storybook, nestjs-pino  
**Storage**: PostgreSQL (auth domain), MongoDB (inventory domain)  
**Testing**: Jest unit tests with mocked dependencies (`jest.mock()`), no real DB in unit tests  
**Target Platform**: Linux server/container runtime for backend services, web browsers for frontend and Storybook review
**Project Type**: Monorepo web platform (frontend + API gateway + microservices + shared UI/types packages)  
**Performance Goals**: End-to-end core request under 500ms; 100% correlation ID propagation in request logs; 100% reusable shared components documented in Storybook  
**Constraints**: GraphQL-only client boundary, async-only internal communication, gateway-owned auth, fail-fast 503 on broker outage, 401 on invalid token, no `console.log`, lightweight broker payloads  
**Scale/Scope**: PoC scope with 4 apps (`web`, `api-gateway`, `auth-service`, `inventory-service`) and 2 shared packages (`ui`, `types`)

## Constitution Check

_GATE: Must pass before Phase 0 research. Re-check after Phase 1 design._

- **Reliability & Traceability**: PASS — correlation ID generation and propagation are required across gateway and services.
- **Absolute Decoupling**: PASS — internal service communication remains asynchronous through broker contracts only.
- **Strict Clean Architecture**: PASS — service layering (`domain`, `application`, `infrastructure`, `presentation`) is enforced.
- **Data Ownership**: PASS — no cross-service direct DB access and gateway avoids direct DB operations.
- **Type Safety & Test Mandate**: PASS — strict TypeScript and mocked unit tests for use cases are required.
- **Shared Ecosystem**: PASS — reusable UI components and shared types are centralized in `packages/`, including Storybook documentation.
- **Observability First**: PASS — structured JSON logs and mandatory `correlationId` in every log line are required.

## Project Structure

### Documentation (this feature)

```text
specs/001-init-architecture-spec/
├── plan.md
├── research.md
├── data-model.md
├── quickstart.md
├── contracts/
└── tasks.md
```

### Source Code (repository root)

```text
apps/
├── web/
├── api-gateway/
├── auth-service/
└── inventory-service/

packages/
├── ui/
└── types/

document/
└── architecture.md
```

**Structure Decision**: Keep a Turborepo monorepo with domain-owned backend services and shared cross-app packages. Storybook is treated as the shared UI package documentation surface to improve design consistency and component reuse.

## Complexity Tracking

No constitution violations identified; no exception handling required.

### Post-Design Re-Check (After Phase 1)

- **Reliability & Traceability**: PASS — contracts and quickstart require correlation continuity and deterministic error behavior.
- **Absolute Decoupling**: PASS — `contracts/internal-rmq-contract.md` preserves async-only internal boundaries.
- **Strict Clean Architecture**: PASS — `data-model.md` defines interface-driven use cases and layered service structure.
- **Shared Ecosystem**: PASS — `contracts/ui-storybook-contract.md` formalizes shared component documentation in Storybook.
- **Type Safety & Testing**: PASS — test expectations remain mocked and isolated from live databases.
- **Observability First**: PASS — gateway/service log requirements are explicitly retained in contracts and validation steps.
