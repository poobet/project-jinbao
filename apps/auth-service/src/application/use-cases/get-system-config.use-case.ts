import { Inject, Injectable } from '@nestjs/common';
import type { StandardizedError } from '@project-jinbao/types';
import { ErrorCode } from '@project-jinbao/types';
import {
  type ISystemConfigRepository,
  SYSTEM_CONFIG_REPOSITORY,
} from '../../domain/repositories/system-config-repository.interface';
import type { SystemConfig } from '../../domain/entities/system-config.entity';

@Injectable()
export class GetSystemConfigUseCase {
  constructor(
    @Inject(SYSTEM_CONFIG_REPOSITORY)
    private readonly systemConfigRepository: ISystemConfigRepository,
  ) {}

  async execute(key: string): Promise<SystemConfig> {
    const config = await this.systemConfigRepository.findByKey(key);
    if (!config) {
      const error: StandardizedError = {
        code: ErrorCode.NOT_FOUND,
        message: `System config '${key}' not found.`,
      };
      throw error;
    }
    return config;
  }
}
