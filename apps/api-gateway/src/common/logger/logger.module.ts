import { Global, Module } from '@nestjs/common';
import { LoggerModule as PinoLoggerModule } from 'nestjs-pino';
import { v4 as uuidv4 } from 'uuid';
import type { IncomingMessage } from 'http';

/**
 * LoggerModule — configures nestjs-pino with correlationId injection.
 * Every log entry will carry `correlationId` from the incoming request header
 * (or a freshly-generated UUID if none is provided).
 */
@Global()
@Module({
  imports: [
    PinoLoggerModule.forRoot({
      pinoHttp: {
        level: process.env['NODE_ENV'] !== 'production' ? 'debug' : 'info',
        transport:
          process.env['NODE_ENV'] !== 'production'
            ? { target: 'pino-pretty', options: { colorize: true } }
            : undefined,
        genReqId: (req: IncomingMessage) => {
          const header = req.headers['x-correlation-id'];
          return Array.isArray(header) ? (header[0] ?? uuidv4()) : (header ?? uuidv4());
        },
        customProps: (req) => ({
          correlationId: req.id,
        }),
      },
    }),
  ],
  exports: [PinoLoggerModule],
})
export class LoggerModule {}
