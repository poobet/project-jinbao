import { Injectable, OnModuleInit, OnModuleDestroy } from '@nestjs/common';
import { PrismaClient } from '@prisma-generated/auth-client';
import type { RefreshToken } from '../../domain/entities/refresh-token.entity';
import type {
  IRefreshTokenRepository,
  CreateRefreshTokenInput,
} from '../../domain/repositories/refresh-token-repository.interface';

@Injectable()
export class PrismaRefreshTokenRepository
  implements IRefreshTokenRepository, OnModuleInit, OnModuleDestroy
{
  private readonly prisma = new PrismaClient();

  async onModuleInit(): Promise<void> {
    await this.prisma.$connect();
  }

  async onModuleDestroy(): Promise<void> {
    await this.prisma.$disconnect();
  }

  async findByTokenHash(tokenHash: string): Promise<RefreshToken | null> {
    const row = await this.prisma.refreshToken.findUnique({ where: { tokenHash } });
    if (!row) return null;
    return this.mapToDomain(row);
  }

  async create(input: CreateRefreshTokenInput): Promise<RefreshToken> {
    const row = await this.prisma.refreshToken.create({
      data: {
        tokenHash: input.tokenHash,
        userId: input.userId,
        familyId: input.familyId,
        expiresAt: input.expiresAt,
      },
    });
    return this.mapToDomain(row);
  }

  async revokeById(id: string): Promise<void> {
    await this.prisma.refreshToken.update({
      where: { id },
      data: { isRevoked: true },
    });
  }

  async revokeByFamily(familyId: string): Promise<void> {
    await this.prisma.refreshToken.updateMany({
      where: { familyId },
      data: { isRevoked: true },
    });
  }

  async revokeAllByUserId(userId: string): Promise<void> {
    await this.prisma.refreshToken.updateMany({
      where: { userId },
      data: { isRevoked: true },
    });
  }

  async deleteExpired(): Promise<number> {
    const result = await this.prisma.refreshToken.deleteMany({
      where: { expiresAt: { lt: new Date() } },
    });
    return result.count;
  }

  private mapToDomain(row: {
    id: string;
    tokenHash: string;
    userId: string;
    familyId: string;
    isRevoked: boolean;
    expiresAt: Date;
    createdAt: Date;
  }): RefreshToken {
    return {
      id: row.id,
      tokenHash: row.tokenHash,
      userId: row.userId,
      familyId: row.familyId,
      isRevoked: row.isRevoked,
      expiresAt: row.expiresAt,
      createdAt: row.createdAt,
    };
  }
}
