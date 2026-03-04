import { Inject, Injectable } from '@nestjs/common';
import type { StandardizedError } from '@project-jinbao/types';
import { ErrorCode } from '@project-jinbao/types';
import {
  type IRoleRepository,
  ROLE_REPOSITORY,
} from '../../domain/repositories/role-repository.interface';
import type { Role } from '../../domain/entities/role.entity';

export interface CreateRoleInput {
  readonly name: string;
  readonly description?: string;
}

@Injectable()
export class CreateRoleUseCase {
  constructor(
    @Inject(ROLE_REPOSITORY)
    private readonly roleRepository: IRoleRepository,
  ) {}

  async execute(input: CreateRoleInput): Promise<Role> {
    // 1. Check duplicate name
    const existing = await this.roleRepository.findByName(input.name);
    if (existing) {
      const error: StandardizedError = {
        code: ErrorCode.ROLE_ALREADY_EXISTS,
        message: `A role with name '${input.name}' already exists.`,
      };
      throw error;
    }

    // 2. Create custom role (isSystem: false is set by repository)
    return this.roleRepository.create({
      name: input.name,
      description: input.description ?? undefined,
    });
  }
}
