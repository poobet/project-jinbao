# Quickstart: Initial Architecture Setup

## Goal

Stand up the baseline monorepo architecture and validate gateway-to-service request flow, identity propagation, and correlation-based observability.

## Prerequisites

- Node.js 22+
- Package manager configured for monorepo workflows
- RabbitMQ instance available
- PostgreSQL and MongoDB instances available

## 1) Install dependencies

From repository root, install all workspace dependencies.

## 2) Configure environment variables

Set environment values for:

- Gateway authentication settings
- RabbitMQ connection and exchange/queue bindings
- Auth service data store
- Inventory service data store
- Logging level and format

## 3) Start infrastructure services

Start RabbitMQ, PostgreSQL, and MongoDB using your preferred local or containerized setup.

## 4) Start monorepo applications

Run the monorepo start command to launch:

- `apps/web`
- `apps/api-gateway`
- `apps/auth-service`
- `apps/inventory-service`

## 5) Validate core request path

Execute one authenticated client operation through gateway and verify:

- Request is accepted at single API entry point
- Internal communication uses broker message exchange
- Response returns synchronously to client

## 6) Validate security boundary

Send invalid/expired token and verify gateway rejects immediately with 401-equivalent error.

## 7) Validate broker-failure behavior

Temporarily make broker unavailable and verify gateway fails fast with 503-equivalent error.

## 8) Validate observability

For one end-to-end request, confirm all gateway and service logs include same correlation ID.

## 9) Validate error propagation

Trigger service-level domain error and verify gateway returns translated client-safe standardized error.

## 10) Run unit tests

Run workspace test command and verify use-case unit tests pass with mocked dependencies only.

## 11) Start and verify Storybook

Run Storybook for the shared UI package and verify:

- Shared reusable components are visible in Storybook navigation.
- Each reusable component has at least one documented state.
- Documented stories are usable as implementation references for consuming apps.
