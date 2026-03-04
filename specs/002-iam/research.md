# Phase 0 Research: Phase 1 — Identity & Access Management (IAM)

## Decision 1: Token Signing/Verification Stack

- **Decision**: Use `@nestjs/jwt` in `auth-service` for token issuance and keep `passport-jwt` strategy in API Gateway for verification.
- **Rationale**: Keeps issuance/verification compatible in existing NestJS stack and minimizes framework glue code.
- **Alternatives considered**:
  - `jose` everywhere: modern but introduces migration complexity without clear Phase 1 value.
  - Custom verification pipeline: duplicates stable gateway auth behavior.

## Decision 2: Refresh Token Persistence + Rotation

- **Decision**: Use opaque refresh tokens, store only SHA-256 token hash in PostgreSQL (`RefreshToken`) with `familyId`, `expiresAt`, `isRevoked`, and rotate on every refresh.
- **Rationale**: Supports revocation/replay protection (revoke whole family on replay) and meets FR-028/FR-030/SC-018.
- **Alternatives considered**:
  - Plaintext token storage: unacceptable breach impact.
  - JWT refresh tokens without DB state: incompatible with strict revocation guarantees.

## Decision 3: Cookie Session Transport Model

- **Decision**: Use `HttpOnly + Secure + SameSite` cookies for access/refresh sessions; prohibit token storage in `localStorage` and `sessionStorage`.
- **Rationale**: Aligns with clarified spec and reduces token exfiltration risk through client-side JavaScript.
- **Alternatives considered**:
  - `localStorage`/`sessionStorage`: weaker XSS posture.
  - in-memory only: poor session continuity.

## Decision 4: Refresh Flow Transport

- **Decision**: `refreshToken` is cookie-only at gateway (no refresh-token argument in GraphQL API).
- **Rationale**: Preserves no-token-in-JS model and keeps refresh credentials out of browser app state.
- **Alternatives considered**:
  - GraphQL token argument: easier to wire, but conflicts with clarified cookie-only security model.
  - dual-mode input + cookie: increases attack surface and test matrix.

## Decision 5: CSRF Protection Strategy

- **Decision**: Use `SameSite` cookies + double-submit CSRF token (`X-CSRF-Token` header must match CSRF cookie) for state-changing operations.
- **Rationale**: Explicitly required by clarified spec (FR-042), framework-agnostic, easy to test at gateway boundary.
- **Alternatives considered**:
  - SameSite only: weaker guarantee in mixed client scenarios.
  - Origin/Referer checks only: insufficient as sole control.

## Decision 6: Logout Semantics

- **Decision**: Add authenticated GraphQL `logout` mutation that triggers `auth.logout` and clears/expires cookies at gateway while revoking caller refresh-token family.
- **Rationale**: Makes server-assisted logout explicit, auditable, and testable (FR-043 / SC-025).
- **Alternatives considered**:
  - client-only logout: cannot guarantee token revocation.
  - REST-only logout endpoint: inconsistent with gateway GraphQL contract.

## Decision 7: Reject User Data Retention

- **Decision**: `rejectUser` performs PII hard-delete of pending account and writes anonymized rejection audit record.
- **Rationale**: Balances privacy minimization with compliance traceability and resolves prior ambiguity.
- **Alternatives considered**:
  - soft-delete as `REJECTED`: retains unnecessary personal data.
  - pure hard-delete with no audit: weak traceability.

## Decision 8: Password Expiry Enforcement

- **Decision**: Enforce `passwordExpired` access-token claim via gateway guard; allow only `changePassword` and `refreshToken` when expired.
- **Rationale**: Centralized authorization enforcement for FR-038 without duplicating resolver checks.
- **Alternatives considered**:
  - per-resolver checks: brittle and non-scalable.
  - middleware-only checks: lacks resolver-level metadata control.

## Decision 9: Seed Strategy

- **Decision**: Keep idempotent Prisma seed for system roles (`ADMIN`, `USER`), bootstrap admin, and default `registrationApprovalRequired=true` config.
- **Rationale**: Required by FR-027/FR-031/FR-039 and SC-017 with repeatable environments.
- **Alternatives considered**:
  - one-shot manual SQL: not reproducible across environments.

## Clarification Resolution Status

All active clarifications in `spec.md` are resolved and reflected in this plan baseline, including:

- reject data retention model,
- cookie-based token storage,
- CSRF mechanism,
- cookie-only refresh transport,
- authenticated logout mutation behavior.
