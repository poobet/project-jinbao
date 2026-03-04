# Project Jinbao

Enterprise Clean Architecture Microservices Platform built with Turborepo, NestJS, Apollo GraphQL, and RabbitMQ.

## Solutions Summary

### Monorepo & Tooling

| Tool        | Version   | Role                                         |
| ----------- | --------- | -------------------------------------------- |
| Turborepo   | ^2.3.3    | Monorepo build system with task caching      |
| pnpm        | 9.15.3    | Package manager with workspace support       |
| TypeScript  | ^5.7.2    | Strict mode across all packages              |
| ESLint      | ^9.18.0   | Linting with `@typescript-eslint` rules      |
| Prettier    | ^3.4.2    | Code formatting                              |

### Applications

| App               | Framework        | Port  | Description                                |
| ----------------- | ---------------- | ----- | ------------------------------------------ |
| `web`             | Next.js 15 (Turbopack) + React 19 | 3000 | Frontend — SSR/SSG pages, Tailwind CSS |
| `api-gateway`     | NestJS 10 + Apollo GraphQL 12 | 3001 | Single GraphQL entry point, JWT auth, RabbitMQ client |
| `auth-service`    | NestJS 10 Microservice | — | IAM — register, login, JWT issue, role/permission management |
| `inventory-service` | NestJS 10 Microservice | — | Inventory CRUD over RabbitMQ + MongoDB |

### Infrastructure (Docker)

| Service    | Image                           | Network  | Host Port       | Purpose                    |
| ---------- | ------------------------------- | -------- | --------------- | -------------------------- |
| RabbitMQ   | rabbitmq:3.13-management-alpine | internal | — (dev: 5672)  | Message broker (AMQP)      |
| PostgreSQL | postgres:16-alpine              | internal | — (dev: 5432)  | Auth service database      |
| MongoDB    | mongo:7-jammy                   | internal | — (dev: 27017) | Inventory service database |
| auth-service | custom Dockerfile             | internal | —              | IAM microservice           |
| inventory-service | custom Dockerfile        | internal | —              | Inventory microservice     |
| api-gateway | custom Dockerfile              | public + internal | **3001**  | GraphQL entry point        |
| web        | custom Dockerfile               | public   | **3000**        | Next.js frontend           |

> **Dev tip:** Infrastructure services (RabbitMQ, PostgreSQL, MongoDB) have host ports commented out by default. Uncomment `ports:` in [docker-compose.yml](docker-compose.yml) to access them directly from your host machine.

### Key Libraries per Layer

| Category          | Library                                         | Used In                         |
| ----------------- | ----------------------------------------------- | ------------------------------- |
| GraphQL           | `@nestjs/graphql` ^12, `@nestjs/apollo` ^12, `graphql` ^16 | api-gateway            |
| ORM               | Prisma ^6 + `@prisma/client` ^6                 | auth-service, inventory-service |
| Messaging         | `@nestjs/microservices`, `amqplib`, `amqp-connection-manager` | all services         |
| Auth              | `@nestjs/jwt` ^11, `@nestjs/passport`, `passport-jwt`, `bcrypt` | api-gateway, auth-service |
| Logging           | `nestjs-pino` ^4, `pino-http`, `pino-pretty`    | all services                    |
| Testing           | Jest ^29, `ts-jest`, `@nestjs/testing`, `@testing-library/react` | all apps         |
| Shared UI         | Storybook 8, Tailwind CSS ^3, Vite ^6           | packages/ui                     |
| Utilities         | `uuid` ^11, `rxjs` ^7                           | api-gateway                     |

### Shared Packages

| Package                   | Description                                                    |
| ------------------------- | -------------------------------------------------------------- |
| `@project-jinbao/types`   | Shared TypeScript interfaces — errors, IAM context, RMQ patterns |
| `@project-jinbao/ui`      | Shared React component library with Tailwind + Storybook       |

## Tech Stack

| Layer             | Technology                                    |
| ----------------- | --------------------------------------------- |
| Monorepo          | Turborepo + pnpm workspaces                   |
| Frontend          | Next.js 15 + React 19                         |
| API Gateway       | NestJS + Apollo GraphQL (code-first)          |
| Auth Service      | NestJS + RabbitMQ + Prisma + PostgreSQL       |
| Inventory Service | NestJS + RabbitMQ + Prisma + MongoDB          |
| Shared UI         | Tailwind CSS + Storybook 8                    |
| Logging           | nestjs-pino (structured JSON + correlationId) |
| Testing           | Jest (strict mocks, no real DB)               |

## Architecture

![Architecture Diagram](docs/images/architecture-diagram.png)

Paste the code below at [eraser.io/diagramgpt](https://www.eraser.io/diagramgpt) to regenerate or edit the diagram:

```
direction right

User [icon: users, color: blue]

group public [label: "Public Network", color: blue] {
  web [icon: react, label: "web\n:3000 (Next.js 15)"]
  api-gateway [icon: server, label: "api-gateway\n:3001 (GraphQL)"]
}

group internal [label: "Internal Network (Docker)", color: gray] {
  rabbitmq [icon: rabbitmq, label: "RabbitMQ\n(AMQP broker)"]
  auth-service [icon: lock, label: "auth-service\n(NestJS)"]
  inventory-service [icon: box, label: "inventory-service\n(NestJS)"]
  postgres [icon: postgresql, label: "PostgreSQL\n(auth_db)"]
  mongodb [icon: mongodb, label: "MongoDB\n(inventory_db)"]
}

User > web: HTTP
User > api-gateway: GraphQL
web > api-gateway: GraphQL
api-gateway > rabbitmq: AMQP
rabbitmq > auth-service: MessagePattern
rabbitmq > inventory-service: MessagePattern
auth-service > postgres
inventory-service > mongodb
```

**Clean Architecture layers** (per service):

```
domain/          ← Pure TypeScript entities + repository interfaces (ZERO framework imports)
application/     ← Use cases (NestJS @Injectable, no DB/transport imports)
infrastructure/  ← Prisma adapters, RabbitMQ clients
presentation/    ← NestJS controllers (@MessagePattern), interceptors
```

## Prerequisites

- Node.js 22 LTS
- pnpm 9.15.3 (`npm install -g pnpm@9.15.3`)
- Docker & Docker Compose (for local infrastructure)

## Quick Start

```bash
# 1. Clone and install dependencies
git clone <repo-url> project-jinbao
cd project-jinbao
pnpm install

# 2. Set up environment
cp .env.example .env
# Edit .env with your credentials

# 3. Start infrastructure (RabbitMQ, PostgreSQL, MongoDB)
docker compose up -d

# 4. Run Prisma migrations
pnpm --filter auth-service exec prisma migrate dev
pnpm --filter inventory-service exec prisma generate

# 5. Start all services in development mode
pnpm dev

# 6. Access the platform
#   - GraphQL Playground: http://localhost:3001/graphql
#   - Next.js frontend:   http://localhost:3000
#   - Storybook:          cd packages/ui && pnpm storybook
```

## Development Commands

```bash
# Build all workspaces
pnpm build

# Run all tests
pnpm test

# Lint all workspaces
pnpm lint

# Start specific app
pnpm --filter api-gateway dev
pnpm --filter auth-service dev
pnpm --filter inventory-service dev
pnpm --filter web dev

# Run Storybook
pnpm --filter @project-jinbao/ui storybook
```

## Workspace Structure

```
apps/
  web/               # Next.js frontend
  api-gateway/       # NestJS Apollo GraphQL gateway
  auth-service/      # NestJS auth microservice (PostgreSQL)
  inventory-service/ # NestJS inventory microservice (MongoDB)
packages/
  types/             # Shared TypeScript interfaces (errors, context, patterns)
  ui/                # Shared React components (Tailwind + Storybook)
specs/               # Feature specifications and implementation plans
document/            # Architecture documentation
```

## Environment Variables

See [.env.example](.env.example) for all required variables.

## Architecture Decisions

Key decisions are documented in [`specs/001-init-architecture-spec/research.md`](specs/001-init-architecture-spec/research.md):

- **D-001**: GraphQL is the ONLY external boundary — no REST endpoints
- **D-004**: Fail-fast 503 when RabbitMQ broker is unavailable
- **D-005**: JWT rejected at gateway with 401 — never forwarded to services
- **D-006**: Standardized Error Object `{code, message}` for all service errors
- **D-007**: `correlationId` is mandatory on every log entry across all services
- **D-008**: `domain/` layers must have ZERO NestJS/Prisma/transport imports
- **D-009**: Jest unit tests use strict `jest.mock()` — no real database connections

## Contributing

1. Follow the Clean Architecture layer rules (see D-008)
2. All logs must include `correlationId` — never use `console.log`
3. TypeScript strict mode — no `any` type allowed
4. TDD: write failing tests before implementing use cases
5. Domain entities must be pure TypeScript interfaces
