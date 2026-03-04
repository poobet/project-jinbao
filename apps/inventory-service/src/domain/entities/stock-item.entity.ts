/**
 * StockItem domain entity — represents an inventory item.
 * CRITICAL: Zero framework imports. Pure domain model.
 */
export interface StockItem {
  readonly id: string;
  readonly sku: string;
  readonly name: string;
  readonly description?: string;
  readonly quantity: number;
  readonly unitPrice: number;
  readonly createdAt: Date;
  readonly updatedAt: Date;
}

export interface CreateStockItemInput {
  readonly sku: string;
  readonly name: string;
  readonly description?: string;
  readonly quantity: number;
  readonly unitPrice: number;
}

export interface UpdateStockItemInput {
  readonly name?: string;
  readonly description?: string;
  readonly quantity?: number;
  readonly unitPrice?: number;
}
