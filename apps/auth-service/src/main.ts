import { NestFactory } from '@nestjs/core';
import { type MicroserviceOptions, Transport } from '@nestjs/microservices';
import { Logger } from 'nestjs-pino';
import { AuthModule } from './auth.module';

async function bootstrap(): Promise<void> {
  const app = await NestFactory.createMicroservice<MicroserviceOptions>(AuthModule, {
    transport: Transport.RMQ,
    options: {
      urls: [process.env['RABBITMQ_URL'] ?? 'amqp://localhost:5672'],
      queue: process.env['AUTH_QUEUE'] ?? 'auth_queue',
      queueOptions: { durable: true },
      noAck: false,
      prefetchCount: 1,
    },
  });
  app.useLogger(app.get(Logger));
  await app.listen();
}

void bootstrap();
