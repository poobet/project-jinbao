import { Injectable, OnModuleInit, OnModuleDestroy } from '@nestjs/common';
import {
  PrismaClient,
  type AccountStatus as PrismaAccountStatus,
} from '@prisma-generated/auth-client';
import type { User, CreateUserInput } from '../../domain/entities/user.entity';
import { AccountStatus } from '../../domain/entities/user.entity';
import type { IUserRepository } from '../../domain/repositories/user-repository.interface';

@Injectable()
export class PrismaUserRepository implements IUserRepository, OnModuleInit, OnModuleDestroy {
  private readonly prisma = new PrismaClient();

  async onModuleInit(): Promise<void> {
    await this.prisma.$connect();
  }

  async onModuleDestroy(): Promise<void> {
    await this.prisma.$disconnect();
  }

  async findById(id: string): Promise<User | null> {
    const row = await this.prisma.user.findUnique({ where: { id } });
    if (!row) return null;
    return this.mapToDomain(row);
  }

  async findByEmail(email: string): Promise<User | null> {
    const row = await this.prisma.user.findUnique({ where: { email } });
    if (!row) return null;
    return this.mapToDomain(row);
  }

  async findByUsername(username: string): Promise<User | null> {
    const row = await this.prisma.user.findUnique({ where: { username } });
    if (!row) return null;
    return this.mapToDomain(row);
  }

  async create(input: CreateUserInput): Promise<User> {
    const row = await this.prisma.user.create({
      data: {
        username: input.username,
        email: input.email,
        passwordHash: input.passwordHash,
        firstName: input.firstName,
        lastName: input.lastName,
        status: input.status as PrismaAccountStatus,
        roleId: input.roleId,
      },
    });
    return this.mapToDomain(row);
  }

  async updateStatus(id: string, status: AccountStatus): Promise<User> {
    const row = await this.prisma.user.update({
      where: { id },
      data: { status: status as PrismaAccountStatus },
    });
    return this.mapToDomain(row);
  }

  async updateRole(id: string, roleId: string): Promise<User> {
    const row = await this.prisma.user.update({
      where: { id },
      data: { roleId },
    });
    return this.mapToDomain(row);
  }

  async updatePassword(id: string, passwordHash: string, passwordChangedAt: Date): Promise<User> {
    const row = await this.prisma.user.update({
      where: { id },
      data: { passwordHash, passwordChangedAt },
    });
    return this.mapToDomain(row);
  }

  async delete(id: string): Promise<void> {
    await this.prisma.user.delete({ where: { id } });
  }

  private mapToDomain(row: {
    id: string;
    username: string;
    email: string;
    passwordHash: string;
    firstName: string;
    lastName: string;
    status: PrismaAccountStatus;
    roleId: string;
    passwordChangedAt: Date;
    createdAt: Date;
    updatedAt: Date;
  }): User {
    return {
      id: row.id,
      username: row.username,
      email: row.email,
      passwordHash: row.passwordHash,
      firstName: row.firstName,
      lastName: row.lastName,
      status: row.status as AccountStatus,
      roleId: row.roleId,
      passwordChangedAt: row.passwordChangedAt,
      createdAt: row.createdAt,
      updatedAt: row.updatedAt,
    };
  }
}
