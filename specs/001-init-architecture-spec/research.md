# Phase 0 Research: Initial Architecture Setup

## Decision 1: Client Boundary Protocol

- Decision: Expose a single synchronous GraphQL entry point at the gateway.
- Rationale: Keeps client integration simple, enforces one policy boundary for auth, and centralizes schema evolution.
- Alternatives considered:
  - REST endpoints per service: rejected due to fragmented client contracts.
  - GraphQL in every service: rejected due to cross-cutting auth and observability duplication.

## Decision 2: Internal Communication Pattern

- Decision: Use asynchronous message broker communication for all internal service interactions.
- Rationale: Preserves service decoupling, enables resilient retry/dead-letter patterns, and aligns with constitution constraints.
- Alternatives considered:
  - Direct HTTP service calls: rejected because it introduces temporal coupling.
  - Shared database integration: rejected because it violates data ownership.

## Decision 3: Authentication Trust Boundary

- Decision: Validate JWT only at the gateway; forward trusted `userId` context to services.
- Rationale: Reduces duplicate token logic and enforces a single security boundary.
- Alternatives considered:
  - Each service verifies JWT: rejected due to duplicated security logic and inconsistent policy risk.
  - Anonymous pass-through: rejected due to security and auditability gaps.

## Decision 4: Failure Handling for Broker Unavailability

- Decision: Fail fast at gateway with HTTP 503 / GraphQL error when broker is unavailable.
- Rationale: Avoids latent request pile-up and provides deterministic client behavior.
- Alternatives considered:
  - Gateway retries before returning: rejected for synchronous request-path latency risk.
  - Queue-and-respond-later: rejected because core interaction is synchronous.

## Decision 5: Invalid Token Handling

- Decision: Reject invalid/expired tokens immediately at gateway with HTTP 401 / GraphQL error.
- Rationale: Prevents unauthorized requests from entering internal systems.
- Alternatives considered:
  - Pass through as anonymous: rejected for policy violation.
  - Opportunistic refresh at gateway: rejected because refresh flow is not specified in this feature scope.

## Decision 6: Cross-Service Error Contract

- Decision: Services return standardized error object (`code`, `message`) through broker response path.
- Rationale: Enables consistent gateway translation and safe client-facing errors.
- Alternatives considered:
  - Raw exceptions through transport: rejected due to unstable, implementation-leaking error shapes.
  - Status-code-only transport payloads: rejected due to poor domain-error expressiveness.

## Decision 7: Logging and Traceability

- Decision: Use structured JSON logs with mandatory correlation ID on every log entry.
- Rationale: Supports end-to-end tracing and incident debugging across distributed components.
- Alternatives considered:
  - Plain text logging: rejected because correlation analysis is fragile.
  - Partial correlation coverage: rejected because it breaks trace continuity.

## Decision 8: Service Layering Standard

- Decision: Enforce `domain`, `application`, `infrastructure`, `presentation` layers for each microservice.
- Rationale: Protects business rules from framework/database coupling and improves testability.
- Alternatives considered:
  - Framework-first service layout: rejected due to long-term coupling.
  - Mixed-layer modules: rejected due to dependency rule violations.

## Decision 9: Testing Strategy

- Decision: Require Jest unit tests for every application use case with mocked repository interfaces.
- Rationale: Fast feedback and deterministic tests without external infrastructure dependencies.
- Alternatives considered:
  - Integration-only tests: rejected due to slower and less isolated feedback.
  - Real DB in unit tests: rejected due to instability and constitution violation.

## Decision 10: Shared UI Documentation Strategy

- Decision: Document reusable shared UI components in Storybook within the shared UI package.
- Rationale: Provides an isolated review surface for component behavior, improves consistency across apps, and supports design/development collaboration.
- Alternatives considered:
  - Scattered component examples in app pages: rejected due to duplication and weak discoverability.
  - README-only component docs: rejected due to lack of visual state verification.

## Clarification Resolution Status

All previously identified clarification points are now resolved in `spec.md`:

- Broker outage behavior
- Invalid token behavior
- Standardized cross-service error propagation
- Shared UI component documentation with Storybook
