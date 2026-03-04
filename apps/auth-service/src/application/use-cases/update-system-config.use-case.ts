import { Inject, Injectable } from '@nestjs/common';
import {
  type ISystemConfigRepository,
  SYSTEM_CONFIG_REPOSITORY,
} from '../../domain/repositories/system-config-repository.interface';
import type { SystemConfig } from '../../domain/entities/system-config.entity';

@Injectable()
export class UpdateSystemConfigUseCase {
  constructor(
    @Inject(SYSTEM_CONFIG_REPOSITORY)
    private readonly systemConfigRepository: ISystemConfigRepository,
  ) {}

  async execute(key: string, value: string): Promise<SystemConfig> {
    return this.systemConfigRepository.upsert(key, value);
  }
}
