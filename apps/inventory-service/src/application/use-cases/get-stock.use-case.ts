import { Inject, Injectable } from '@nestjs/common';
import type { StockItem } from '../../domain/entities/stock-item.entity';
import {
  IStockRepository,
  STOCK_REPOSITORY,
} from '../../domain/repositories/stock-repository.interface';

@Injectable()
export class GetStockUseCase {
  constructor(
    @Inject(STOCK_REPOSITORY)
    private readonly stockRepository: IStockRepository,
  ) {}

  async execute(): Promise<StockItem[]> {
    return this.stockRepository.findAll();
  }

  async executeById(id: string): Promise<StockItem | null> {
    return this.stockRepository.findById(id);
  }
}
