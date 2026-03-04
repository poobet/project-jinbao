import { Injectable, type OnModuleInit, type OnModuleDestroy } from '@nestjs/common';
import { PrismaClient } from '@prisma-generated/auth-client';
import type { RejectedUserAudit } from '../../domain/entities/rejected-user-audit.entity';
import type {
  IRejectedUserAuditRepository,
  CreateRejectedUserAuditInput,
} from '../../domain/repositories/rejected-user-audit-repository.interface';

@Injectable()
export class PrismaRejectedUserAuditRepository
  implements IRejectedUserAuditRepository, OnModuleInit, OnModuleDestroy
{
  private readonly prisma = new PrismaClient();

  async onModuleInit(): Promise<void> {
    await this.prisma.$connect();
  }

  async onModuleDestroy(): Promise<void> {
    await this.prisma.$disconnect();
  }

  async create(input: CreateRejectedUserAuditInput): Promise<RejectedUserAudit> {
    const row = await this.prisma.rejectedUserAudit.create({
      data: {
        userIdHash: input.userIdHash,
        reason: input.reason ?? null,
        rejectedBy: input.rejectedBy,
        correlationId: input.correlationId,
      },
    });
    return this.mapToDomain(row);
  }

  private mapToDomain(row: {
    id: string;
    userIdHash: string;
    reason: string | null;
    rejectedBy: string;
    correlationId: string;
    createdAt: Date;
  }): RejectedUserAudit {
    return {
      id: row.id,
      userIdHash: row.userIdHash,
      reason: row.reason,
      rejectedBy: row.rejectedBy,
      correlationId: row.correlationId,
      createdAt: row.createdAt,
    };
  }
}
