import { Module } from '@nestjs/common';
import { ClientsModule, Transport } from '@nestjs/microservices';

export const AUTH_SERVICE = 'AUTH_SERVICE';
export const INVENTORY_SERVICE = 'INVENTORY_SERVICE';

/**
 * RabbitMQ client module for the API Gateway.
 * Provides ClientProxy instances for auth-service and inventory-service.
 * Uses RmqRecordBuilder pattern when sending messages with headers.
 */
@Module({
  imports: [
    ClientsModule.register([
      {
        name: AUTH_SERVICE,
        transport: Transport.RMQ,
        options: {
          urls: [process.env['RABBITMQ_URL'] ?? 'amqp://localhost:5672'],
          queue: process.env['AUTH_QUEUE'] ?? 'auth_queue',
          queueOptions: { durable: true },
        },
      },
      {
        name: INVENTORY_SERVICE,
        transport: Transport.RMQ,
        options: {
          urls: [process.env['RABBITMQ_URL'] ?? 'amqp://localhost:5672'],
          queue: process.env['INVENTORY_QUEUE'] ?? 'inventory_queue',
          queueOptions: { durable: true },
        },
      },
    ]),
  ],
  exports: [ClientsModule],
})
export class RmqClientModule {}
