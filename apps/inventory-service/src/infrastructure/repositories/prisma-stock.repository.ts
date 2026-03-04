import { Injectable, OnModuleInit, OnModuleDestroy } from '@nestjs/common';
import { PrismaClient } from '@prisma-generated/inventory-client';
import type {
  StockItem,
  CreateStockItemInput,
  UpdateStockItemInput,
} from '../../domain/entities/stock-item.entity';
import type { IStockRepository } from '../../domain/repositories/stock-repository.interface';

type PrismaInventoryRow = {
  id: string;
  sku: string;
  name: string;
  description: string | null;
  quantity: number;
  unitPrice: number;
  createdAt: Date;
  updatedAt: Date;
};

@Injectable()
export class PrismaStockRepository implements IStockRepository, OnModuleInit, OnModuleDestroy {
  private readonly prisma = new PrismaClient();

  async onModuleInit(): Promise<void> {
    await this.prisma.$connect();
  }

  async onModuleDestroy(): Promise<void> {
    await this.prisma.$disconnect();
  }

  async findAll(): Promise<StockItem[]> {
    const rows = (await this.prisma.inventoryItem.findMany()) as PrismaInventoryRow[];
    return rows.map((r) => this.mapToDomain(r));
  }

  async findById(id: string): Promise<StockItem | null> {
    const row = await this.prisma.inventoryItem.findUnique({ where: { id } });
    return row ? this.mapToDomain(row as PrismaInventoryRow) : null;
  }

  async findBySku(sku: string): Promise<StockItem | null> {
    const row = await this.prisma.inventoryItem.findUnique({ where: { sku } });
    return row ? this.mapToDomain(row as PrismaInventoryRow) : null;
  }

  async save(input: CreateStockItemInput): Promise<StockItem> {
    const row = await this.prisma.inventoryItem.create({ data: input });
    return this.mapToDomain(row as PrismaInventoryRow);
  }

  async update(id: string, input: UpdateStockItemInput): Promise<StockItem> {
    const row = await this.prisma.inventoryItem.update({ where: { id }, data: input });
    return this.mapToDomain(row as PrismaInventoryRow);
  }

  async delete(id: string): Promise<void> {
    await this.prisma.inventoryItem.delete({ where: { id } });
  }

  async adjustQuantity(id: string, delta: number): Promise<StockItem> {
    const existing = await this.prisma.inventoryItem.findUniqueOrThrow({ where: { id } });
    const newQty = (existing as PrismaInventoryRow).quantity + delta;
    const row = await this.prisma.inventoryItem.update({
      where: { id },
      data: { quantity: newQty },
    });
    return this.mapToDomain(row as PrismaInventoryRow);
  }

  private mapToDomain(row: PrismaInventoryRow): StockItem {
    return {
      id: row.id,
      sku: row.sku,
      name: row.name,
      description: row.description ?? undefined,
      quantity: row.quantity,
      unitPrice: row.unitPrice,
      createdAt: row.createdAt,
      updatedAt: row.updatedAt,
    };
  }
}
