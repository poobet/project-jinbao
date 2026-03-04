# Technical Specification: Project Jinbao

## 1. Project Overview

- **Lead Architect:** POOBET
- **Description:** An enterprise-grade, event-driven microservices platform utilizing a Backend-for-Frontend (BFF) pattern and strict Clean Architecture principles.

## 2. System Architecture

- **Frontend:** Next.js (App Router) for the web application.
- **API Gateway (BFF):** NestJS + Apollo GraphQL. Acts as the single synchronous entry point for the frontend. It holds NO database connections.
- **Message Broker:** RabbitMQ. All internal service-to-service communication is strictly asynchronous.
- **Microservices:** NestJS backend services following Domain-Driven Design (DDD) to separate business logic from infrastructure.
- **Databases:** PostgreSQL (Relational) and MongoDB (Document) managed via Prisma ORM.

## 3. Monorepo Workspace (Turborepo)

- `apps/web`: The Next.js client application consuming the GraphQL API.
- `apps/api-gateway`: The BFF routing requests to microservices.
- `apps/auth-service`: Microservice managing identity, roles, and sessions (PostgreSQL).
- `apps/inventory-service`: Microservice managing products and stock (MongoDB).
- `packages/ui`: Shared UI component library using Tailwind CSS and Storybook.
- `packages/types`: Shared TypeScript interfaces and DTOs.

## 4. Current Phase: Phase 1 - Identity & Access Management (IAM)

**Objective:** Implement secure authentication, user management, and Role-Based Access Control (RBAC).

### 4.1 Database Schema (`auth-service`)

- **Role Entity:** `id`, `name` (e.g., ADMIN, USER, MANAGER), `description`.
- **User Entity:** `id`, `username`, `email`, `password` (hashed via bcrypt), `firstName`, `lastName`, `isActive`, `roleId` (relation to Role).

### 4.2 Backend Implementation (`auth-service`)

- **Application Layer:** Implement Use Cases for `Login` (verifies credentials, returns signed JWT), `RegisterUser`, `CreateRole`, and `AssignRole`.
- **Presentation Layer:** Expose RabbitMQ message controllers using `@MessagePattern('auth.*')` and `@MessagePattern('role.*')`. Do not expose HTTP endpoints.

### 4.3 API Gateway Implementation (`api-gateway`)

- **GraphQL:** Expose Code-First mutations and queries (`login`, `register`, `createRole`).
- **Delegation:** Upon receiving a request, generate a `correlationId`, wrap the payload, and send it to `auth-service` via RabbitMQ `ClientProxy`.
- **Context Passing:** Extract `userId` and `role` from the JWT and pass them down to microservices via RabbitMQ headers.

### 4.4 Frontend Implementation (`web` & `ui`)

- **Design System:** Create a highly reusable `LoginForm` component in `packages/ui` with comprehensive `LoginForm.stories.tsx` documentation.
- **Application:** Implement the `/login` page in `apps/web`, handle Apollo Client mutations, securely store the JWT, and handle the redirect to the `/dashboard`.
