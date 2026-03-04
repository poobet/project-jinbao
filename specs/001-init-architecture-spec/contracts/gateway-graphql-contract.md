# Contract: Gateway GraphQL Interface

## Purpose

Define the client-facing synchronous API boundary exposed by the gateway.

## Transport

- Protocol: HTTP(S)
- Endpoint: `POST /graphql`
- Interaction style: Request/response (synchronous)

## Request Contract

- Authentication: Bearer token required for protected operations.
- Accepted operation types: Query and Mutation.
- Payload shape:
  - `query` (string, required)
  - `variables` (object, optional)
  - `operationName` (string, optional)

## Gateway Responsibilities

- Verify token validity and expiry.
- Extract trusted user identity context.
- Generate one correlation ID per request.
- Do not expose token to internal services.

## Error Contract

- Unauthorized token: 401-equivalent GraphQL error.
- Internal broker unavailable: 503-equivalent GraphQL error.
- Internal service domain failure: mapped standardized client-safe GraphQL error.

## Non-Functional Contract

- Correlation ID must appear in all logs emitted during request lifecycle.
- Gateway must not perform direct database operations.
