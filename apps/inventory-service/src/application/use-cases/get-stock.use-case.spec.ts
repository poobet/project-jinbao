import { GetStockUseCase } from './get-stock.use-case';
import type { IStockRepository } from '../../domain/repositories/stock-repository.interface';
import type { StockItem } from '../../domain/entities/stock-item.entity';

const mockStockRepository: jest.Mocked<IStockRepository> = {
  findAll: jest.fn(),
  findById: jest.fn(),
  findBySku: jest.fn(),
  save: jest.fn(),
  update: jest.fn(),
  delete: jest.fn(),
  adjustQuantity: jest.fn(),
};

describe('GetStockUseCase', () => {
  let useCase: GetStockUseCase;

  beforeEach(() => {
    jest.clearAllMocks();
    useCase = new GetStockUseCase(mockStockRepository);
  });

  describe('execute', () => {
    it('should return all stock items', async () => {
      // Arrange
      const items: StockItem[] = [
        {
          id: 'mongo-id-1',
          sku: 'SKU-001',
          name: 'Widget A',
          description: 'A test widget',
          quantity: 100,
          unitPrice: 9.99,
          createdAt: new Date(),
          updatedAt: new Date(),
        },
      ];
      mockStockRepository.findAll.mockResolvedValue(items);

      // Act
      const result = await useCase.execute();

      // Assert
      expect(result).toEqual(items);
      expect(mockStockRepository.findAll).toHaveBeenCalledTimes(1);
    });

    it('should return an empty array when no items exist', async () => {
      mockStockRepository.findAll.mockResolvedValue([]);
      const result = await useCase.execute();
      expect(result).toEqual([]);
    });

    it('should return a specific item by ID', async () => {
      const item: StockItem = {
        id: 'mongo-id-2',
        sku: 'SKU-002',
        name: 'Widget B',
        quantity: 50,
        unitPrice: 19.99,
        createdAt: new Date(),
        updatedAt: new Date(),
      };
      mockStockRepository.findById.mockResolvedValue(item);

      const result = await useCase.executeById('mongo-id-2');
      expect(result).toEqual(item);
    });

    it('should return null when item is not found by ID', async () => {
      mockStockRepository.findById.mockResolvedValue(null);
      const result = await useCase.executeById('nonexistent-id');
      expect(result).toBeNull();
    });
  });
});
