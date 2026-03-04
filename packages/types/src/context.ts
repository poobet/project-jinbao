/**
 * Request context propagated through the system via RabbitMQ message headers.
 * The correlation ID must appear on every log entry.
 */
export interface RequestContext {
  /** UUID v4 — generated at the API Gateway for each incoming request */
  readonly correlationId: string;
  /** Authenticated user ID (extracted from JWT at gateway; JWT is never forwarded) */
  readonly userId?: string;
  /** ISO-8601 timestamp when the request was received */
  readonly requestedAt: string;
}

/**
 * Factory — create a new RequestContext.
 * Consumers should pass this into every logger call as `{ correlationId }`.
 */
export function createRequestContext(
  correlationId: string,
  options?: Pick<RequestContext, 'userId'>,
): RequestContext {
  return {
    correlationId,
    userId: options?.userId,
    requestedAt: new Date().toISOString(),
  };
}
