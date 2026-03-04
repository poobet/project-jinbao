import { GetSystemConfigUseCase } from '../get-system-config.use-case';
import type { ISystemConfigRepository } from '../../../domain/repositories/system-config-repository.interface';
import type { SystemConfig } from '../../../domain/entities/system-config.entity';

describe('GetSystemConfigUseCase', () => {
  let useCase: GetSystemConfigUseCase;
  let configRepo: jest.Mocked<ISystemConfigRepository>;

  const mockConfig: SystemConfig = {
    id: 'config-1',
    key: 'registrationApprovalRequired',
    value: 'true',
    createdAt: new Date(),
    updatedAt: new Date(),
  };

  beforeEach(() => {
    configRepo = {
      findByKey: jest.fn(),
      upsert: jest.fn(),
    };

    useCase = new GetSystemConfigUseCase(configRepo);
  });

  it('should return config when found', async () => {
    configRepo.findByKey.mockResolvedValue(mockConfig);

    const result = await useCase.execute('registrationApprovalRequired');

    expect(result).toEqual(mockConfig);
    expect(configRepo.findByKey).toHaveBeenCalledWith('registrationApprovalRequired');
  });

  it('should throw NOT_FOUND when config key does not exist', async () => {
    configRepo.findByKey.mockResolvedValue(null);

    await expect(useCase.execute('nonexistent')).rejects.toMatchObject({
      code: 'NOT_FOUND',
    });
  });
});
