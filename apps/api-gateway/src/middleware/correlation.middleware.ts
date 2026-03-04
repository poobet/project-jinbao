import { Injectable, type NestMiddleware } from '@nestjs/common';
import type { Request, Response, NextFunction } from 'express';
import { v4 as uuidv4 } from 'uuid';

/**
 * CorrelationMiddleware — generates or forwards the correlationId for every request.
 * - If `x-correlation-id` header is present, reuses it (caller-supplied).
 * - Otherwise generates a new UUID v4.
 * The correlationId is set on `req.headers` so nestjs-pino picks it up automatically
 * via `genReqId` in the LoggerModule configuration.
 * The response header is also set for client-side observability.
 */
@Injectable()
export class CorrelationMiddleware implements NestMiddleware {
  use(req: Request, res: Response, next: NextFunction): void {
    const incoming = req.headers['x-correlation-id'];
    const correlationId: string = (Array.isArray(incoming) ? incoming[0] : incoming) ?? uuidv4();

    // Attach to request for downstream use (genReqId in LoggerModule reads this)
    req.headers['x-correlation-id'] = correlationId;

    // Expose on response for client/logging correlation
    res.setHeader('x-correlation-id', correlationId);

    next();
  }
}
