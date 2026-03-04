# Contract: Internal Broker Message Interface

## Purpose

Define asynchronous request/response contract between gateway and internal services.

## Message Envelope

- Headers (required):
  - `correlationId` (string)
  - `userId` (string)
- Payload (required): Lightweight operation-specific input object.

## Request Rules

- Gateway sends messages with immutable `correlationId` for full flow.
- JWT token must never be forwarded in payload or headers.
- Payload must avoid large objects/files.

## Response Rules

- Success response: operation result payload.
- Error response: standardized error object with:
  - `code` (stable machine-readable value)
  - `message` (client-safe human-readable message)

## Failure Semantics

- If broker path is unavailable during request dispatch, gateway returns 503-equivalent error without long retries.
- If token is invalid/expired, request is terminated at gateway and no broker message is dispatched.

## Observability Contract

- Every processing log line must include `correlationId`.
- Service logs must preserve incoming `correlationId` from headers unchanged.
