import { Injectable, OnModuleInit, OnModuleDestroy } from '@nestjs/common';
import { PrismaClient } from '@prisma-generated/auth-client';
import type { SystemConfig } from '../../domain/entities/system-config.entity';
import type { ISystemConfigRepository } from '../../domain/repositories/system-config-repository.interface';

@Injectable()
export class PrismaSystemConfigRepository
  implements ISystemConfigRepository, OnModuleInit, OnModuleDestroy
{
  private readonly prisma = new PrismaClient();

  async onModuleInit(): Promise<void> {
    await this.prisma.$connect();
  }

  async onModuleDestroy(): Promise<void> {
    await this.prisma.$disconnect();
  }

  async findByKey(key: string): Promise<SystemConfig | null> {
    const row = await this.prisma.systemConfig.findUnique({ where: { key } });
    if (!row) return null;
    return this.mapToDomain(row);
  }

  async upsert(key: string, value: string): Promise<SystemConfig> {
    const row = await this.prisma.systemConfig.upsert({
      where: { key },
      create: { key, value },
      update: { value },
    });
    return this.mapToDomain(row);
  }

  private mapToDomain(row: {
    id: string;
    key: string;
    value: string;
    createdAt: Date;
    updatedAt: Date;
  }): SystemConfig {
    return {
      id: row.id,
      key: row.key,
      value: row.value,
      createdAt: row.createdAt,
      updatedAt: row.updatedAt,
    };
  }
}
