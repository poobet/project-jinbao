import { Module } from '@nestjs/common';
import { LoggerModule } from './common/logger/logger.module';
import { InventoryController } from './presentation/controllers/inventory.controller';
import { GetStockUseCase } from './application/use-cases/get-stock.use-case';
import { PrismaStockRepository } from './infrastructure/repositories/prisma-stock.repository';
import { STOCK_REPOSITORY } from './domain/repositories/stock-repository.interface';

@Module({
  imports: [LoggerModule],
  controllers: [InventoryController],
  providers: [
    GetStockUseCase,
    {
      provide: STOCK_REPOSITORY,
      useClass: PrismaStockRepository,
    },
  ],
})
export class InventoryModule {}
