# Specification: Enterprise Clean Architecture Microservices

## 1. Overview

This project is an Enterprise-grade Proof of Concept (PoC) for a highly scalable, event-driven microservices architecture. It utilizes a Monorepo approach, exposing a centralized GraphQL API Gateway (BFF) to the frontend, which communicates with isolated backend microservices exclusively via RabbitMQ.

## 2. Tech Stack & Core Technologies

- **Workspace:** Turborepo (Monorepo)
- **Frontend:** Next.js (React)
- **API Gateway:** Nest.js + Apollo GraphQL (Code-First Approach)
- **Microservices:** Nest.js + RabbitMQ Transport
- **Databases:** PostgreSQL (Relational) and MongoDB (Document) via Prisma ORM
- **Design System:** Tailwind CSS + Storybook (in shared packages)
- **Logging & Observability:** Structured JSON Logging (e.g., Pino) with Distributed Tracing (Correlation IDs)
- **Testing:** Jest (Strict unit testing with mocked dependencies)

## 3. Monorepo Project Structure

- `apps/web`: Next.js frontend application.
- `apps/api-gateway`: Nest.js GraphQL API Gateway.
- `apps/auth-service`: Nest.js microservice handling identity (PostgreSQL).
- `apps/inventory-service`: Nest.js microservice handling stock (MongoDB).
- `packages/ui`: Shared Tailwind CSS components & Storybook.
- `packages/types`: Shared TypeScript interfaces and GraphQL output/input types.

## 4. Microservice Internal Structure (Strict Clean Architecture)

Every backend microservice MUST strictly follow this Domain-Driven Design (DDD) layout:

- **`domain/`**: Enterprise business rules (Entities, Repository Interfaces). **NO Nest.js or Prisma imports allowed.**
- **`application/`**: Use Cases and application logic. Must only depend on the `domain/` interfaces.
- **`infrastructure/`**: Prisma Services, Database Adapters, and external integrations.
- **`presentation/`**: RabbitMQ Controllers using `@MessagePattern()`. NO HTTP/GraphQL here.

## 5. API Gateway & Communication Rules

1. **GraphQL Only:** The Gateway exposes a single `POST /graphql` endpoint using `@Resolver()`, `@Query()`, and `@Mutation()`. It MUST NOT connect to any database directly.
2. **Identity & JWT:** The Gateway verifies the JWT, extracts the `userId`, and drops the token. Microservices never see the JWT.
3. **Correlation IDs:** For every incoming GraphQL request, the Gateway MUST generate a unique `correlationId`.
4. **Context Passing:** The Gateway uses `RmqRecordBuilder` to pass the `userId` and `correlationId` via **RabbitMQ Headers**. The actual payload must be kept lightweight (no large objects or files).

## 6. Observability & Logging Rules

1. **No `console.log`:** Use a structured JSON logger (e.g., `nestjs-pino`) injected via dependency injection.
2. **Distributed Tracing:** Every log emitted by ANY service (Gateway or Microservices) MUST include the `correlationId` extracted from the request or RabbitMQ headers to ensure end-to-end traceability.

## 7. Strict Implementation Rules for AI Agents

1. **The Dependency Rule:** Source code dependencies must only point INWARD toward the `domain/` layer.
2. **Dependency Inversion:** Always use interfaces for database access and inject the infrastructure implementations using Nest.js Custom Providers.
3. **Test-Driven:** Every Use Case (`application/`) MUST have a corresponding `.spec.ts` file. Always mock the repository interfaces; never use a real database in unit tests.
4. **Security & Best Practices:** Adhere strictly to Node.js enterprise best practices (input validation, rate limiting, parameterized queries).
