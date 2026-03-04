import type {
  StockItem,
  CreateStockItemInput,
  UpdateStockItemInput,
} from '../entities/stock-item.entity';

/**
 * StockRepository interface — defines persistence contract for the Inventory domain.
 * CRITICAL: No Prisma, MongoDB, or framework imports. Infrastructure implements this.
 */
export interface IStockRepository {
  findAll(): Promise<StockItem[]>;
  findById(id: string): Promise<StockItem | null>;
  findBySku(sku: string): Promise<StockItem | null>;
  save(input: CreateStockItemInput): Promise<StockItem>;
  update(id: string, input: UpdateStockItemInput): Promise<StockItem>;
  delete(id: string): Promise<void>;
  adjustQuantity(id: string, delta: number): Promise<StockItem>;
}

export const STOCK_REPOSITORY = Symbol('IStockRepository');
