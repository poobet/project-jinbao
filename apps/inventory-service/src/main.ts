import { NestFactory } from '@nestjs/core';
import { type MicroserviceOptions, Transport } from '@nestjs/microservices';
import { Logger } from 'nestjs-pino';
import { InventoryModule } from './inventory.module';

async function bootstrap(): Promise<void> {
  const app = await NestFactory.createMicroservice<MicroserviceOptions>(InventoryModule, {
    transport: Transport.RMQ,
    options: {
      urls: [process.env['RABBITMQ_URL'] ?? 'amqp://localhost:5672'],
      queue: process.env['INVENTORY_QUEUE'] ?? 'inventory_queue',
      queueOptions: { durable: true },
      noAck: false,
      prefetchCount: 1,
    },
  });
  app.useLogger(app.get(Logger));
  await app.listen();
}

void bootstrap();
