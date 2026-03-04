import { Injectable, OnModuleInit, OnModuleDestroy } from '@nestjs/common';
import { PrismaClient } from '@prisma-generated/auth-client';
import type { Role } from '../../domain/entities/role.entity';
import type {
  IRoleRepository,
  CreateRoleInput,
} from '../../domain/repositories/role-repository.interface';

@Injectable()
export class PrismaRoleRepository implements IRoleRepository, OnModuleInit, OnModuleDestroy {
  private readonly prisma = new PrismaClient();

  async onModuleInit(): Promise<void> {
    await this.prisma.$connect();
  }

  async onModuleDestroy(): Promise<void> {
    await this.prisma.$disconnect();
  }

  async findById(id: string): Promise<Role | null> {
    const row = await this.prisma.role.findUnique({ where: { id } });
    if (!row) return null;
    return this.mapToDomain(row);
  }

  async findByName(name: string): Promise<Role | null> {
    const row = await this.prisma.role.findUnique({ where: { name } });
    if (!row) return null;
    return this.mapToDomain(row);
  }

  async create(input: CreateRoleInput): Promise<Role> {
    const row = await this.prisma.role.create({
      data: {
        name: input.name,
        description: input.description ?? null,
        isSystem: input.isSystem ?? false,
      },
    });
    return this.mapToDomain(row);
  }

  async delete(id: string): Promise<void> {
    await this.prisma.role.delete({ where: { id } });
  }

  async countUsersByRoleId(roleId: string): Promise<number> {
    return this.prisma.user.count({ where: { roleId } });
  }

  private mapToDomain(row: {
    id: string;
    name: string;
    description: string | null;
    isSystem: boolean;
    createdAt: Date;
    updatedAt: Date;
  }): Role {
    return {
      id: row.id,
      name: row.name,
      description: row.description,
      isSystem: row.isSystem,
      createdAt: row.createdAt,
      updatedAt: row.updatedAt,
    };
  }
}
