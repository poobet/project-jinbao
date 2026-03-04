import { UpdateSystemConfigUseCase } from '../update-system-config.use-case';
import type { ISystemConfigRepository } from '../../../domain/repositories/system-config-repository.interface';
import type { SystemConfig } from '../../../domain/entities/system-config.entity';

describe('UpdateSystemConfigUseCase', () => {
  let useCase: UpdateSystemConfigUseCase;
  let configRepo: jest.Mocked<ISystemConfigRepository>;

  const mockConfig: SystemConfig = {
    id: 'config-1',
    key: 'registrationApprovalRequired',
    value: 'false',
    createdAt: new Date(),
    updatedAt: new Date(),
  };

  beforeEach(() => {
    configRepo = {
      findByKey: jest.fn(),
      upsert: jest.fn().mockResolvedValue(mockConfig),
    };

    useCase = new UpdateSystemConfigUseCase(configRepo);
  });

  it('should upsert config successfully', async () => {
    const result = await useCase.execute('registrationApprovalRequired', 'false');

    expect(result).toEqual(mockConfig);
    expect(configRepo.upsert).toHaveBeenCalledWith('registrationApprovalRequired', 'false');
  });
});
