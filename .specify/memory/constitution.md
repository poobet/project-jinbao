# Constitution: Project Jinbao

## 1. Purpose & Core Values

- **Purpose:** To build a highly resilient, scalable, and fully event-driven microservices platform.
- **Core Values:**
  - **Reliability:** Zero message loss and 100% traceability across the entire system.
  - **Absolute Decoupling:** Backend microservices must operate completely independently. They do not share databases, and they do not communicate synchronously.
  - **Developer & AI Experience:** The monorepo structure must be predictable, modular, and strictly standardized so that both human developers and AI coding agents can navigate and generate code effortlessly.

## 2. Technical Philosophy & Decisions

- **Strict Clean Architecture:** Domain-Driven Design (DDD) is non-negotiable. Business logic (Domain/Application layers) must be completely isolated from frameworks (Nest.js), databases (Prisma), and transport layers (RabbitMQ/GraphQL).
- **Sync vs. Async Boundary:**
  - Client-facing interactions are strictly **Synchronous** via the Apollo GraphQL API Gateway (BFF).
  - Internal service-to-service communication is strictly **Asynchronous** via RabbitMQ.
- **Data Ownership:** Each microservice is the sole source of truth for its domain data. Direct database queries across service boundaries are strictly prohibited.

## 3. Development Standards

- **Type Safety:** 100% Strict TypeScript. The use of the `any` type is strictly forbidden.
- **Testing Mandate:** The Application Layer (Use Cases) must be developed with a Test-Driven mindset.
  - External dependencies (Repositories, Services) MUST be mocked using `jest.mock()`.
  - Unit tests must never connect to a real database.
- **Shared Ecosystem:** Reusable UI components, types, and utility functions must be extracted into the `packages/` workspace (Turborepo) to maintain DRY principles across apps.

## 4. Quality & Security Standards

- **Identity Trust Model:** Backend microservices do NOT decode JWTs. The API Gateway is responsible for authentication. Microservices implicitly trust the `userId` injected into the RabbitMQ headers by the Gateway.
- **Observability First:**
  - **Never** use standard `console.log`.
  - All applications must use a structured JSON logger (e.g., Pino).
  - Every single log entry emitted by ANY service must include a `correlationId` to enable end-to-end distributed tracing.

## 5. Governance & AI Directives

- **AI Agent Compliance:** AI coding assistants (Copilot, Claude, Spec Kit) MUST adhere strictly to this constitution and the defined Agent Skills. Any deviation from these architectural constraints requires explicit approval from the Lead Architect (POOBET).
- **Zero Tolerance:** Leaking infrastructure code (e.g., Prisma models, Nest.js HTTP decorators) into the `domain/` or `application/` layers is a critical violation and must be refactored immediately.
