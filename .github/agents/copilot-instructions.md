# project-jinbao Development Guidelines

Auto-generated from all feature plans. Last updated: 2026-02-22

## Active Technologies
- TypeScript 5.7 (strict), Node.js >=22, NestJS 10, Next.js 15, React 19 + NestJS (`@nestjs/*`), GraphQL (`@nestjs/graphql`, `@nestjs/apollo`), RabbitMQ (`@nestjs/microservices`, `amqplib`), Prisma 6, bcrypt, Pino (`nestjs-pino`), workspace packages (`@project-jinbao/types`, `@project-jinbao/ui`) (002-iam)
- PostgreSQL 16 (auth-service), RabbitMQ 3.13 broker, MongoDB 7 (inventory domain only, out of IAM scope) (002-iam)

- TypeScript (strict mode, no `any`), Node.js 22 LTS + Turborepo, Next.js, NestJS, Apollo GraphQL, RabbitMQ transport, Prisma ORM, Jest, Tailwind CSS, Storybook, nestjs-pino (001-init-architecture-spec)
- PostgreSQL (auth domain), MongoDB (inventory domain) (001-init-architecture-spec)
- TypeScript (strict mode, no `any`), Node.js 22 LTS + Turborepo, NestJS, Next.js 15, Apollo GraphQL (Code-First), Prisma ORM, RabbitMQ transport (`@nestjs/microservices`), bcrypt, jsonwebtoken/jose, Jest, Tailwind CSS, Storybook 8, nestjs-pino (Pino structured logging) (002-iam)
- PostgreSQL (auth domain — User, Role, RefreshToken, SystemConfig tables via Prisma) (002-iam)

- TypeScript (strict mode, no `any`), Node.js 22 LTS + Turborepo, Next.js, NestJS, Apollo GraphQL, RabbitMQ transport, Prisma ORM, Jest, nestjs-pino (001-init-architecture-spec)

## Project Structure

```text
backend/
frontend/
tests/
```

## Commands

npm test; npm run lint

## Code Style

TypeScript (strict mode, no `any`), Node.js 22 LTS: Follow standard conventions

## Recent Changes
- 002-iam: Added TypeScript 5.7 (strict), Node.js >=22, NestJS 10, Next.js 15, React 19 + NestJS (`@nestjs/*`), GraphQL (`@nestjs/graphql`, `@nestjs/apollo`), RabbitMQ (`@nestjs/microservices`, `amqplib`), Prisma 6, bcrypt, Pino (`nestjs-pino`), workspace packages (`@project-jinbao/types`, `@project-jinbao/ui`)

- 002-iam: Added TypeScript (strict mode, no `any`), Node.js 22 LTS + Turborepo, NestJS, Next.js 15, Apollo GraphQL (Code-First), Prisma ORM, RabbitMQ transport (`@nestjs/microservices`), bcrypt, jsonwebtoken/jose, Jest, Tailwind CSS, Storybook 8, nestjs-pino (Pino structured logging)
- 001-init-architecture-spec: Added TypeScript (strict mode, no `any`), Node.js 22 LTS + Turborepo, Next.js, NestJS, Apollo GraphQL, RabbitMQ transport, Prisma ORM, Jest, Tailwind CSS, Storybook, nestjs-pino


<!-- MANUAL ADDITIONS START -->
<!-- MANUAL ADDITIONS END -->
