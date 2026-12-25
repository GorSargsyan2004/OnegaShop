import { BadRequestException, ConflictException } from '@nestjs/common';
import {
  CategoryService,
  normalizeLocalizedName,
  slugifyCategoryId,
} from './category.service';

describe('CategoryService taxonomy, safe delete & brands menu', () => {
  describe('slugifyCategoryId & normalizeLocalizedName', () => {
    it('creates clean underscore slugs from English labels', () => {
      expect(slugifyCategoryId("Women's Perfume")).toBe('womens_perfume');
      expect(slugifyCategoryId('  Gift Sets & Minis!  ')).toBe('gift_sets_minis');
    });

    it('falls back to English when RU or ARM are blank', () => {
      expect(normalizeLocalizedName({ en: 'Gift Sets', ru: '', arm: '  ' })).toEqual({
        en: 'Gift Sets',
        ru: 'Gift Sets',
        arm: 'Gift Sets',
      });
    });
  });

  describe('CategoryService CRUD guards', () => {
    const makePrisma = () => ({
      category: {
        count: jest.fn().mockResolvedValue(5),
        findUnique: jest.fn(),
        findMany: jest.fn().mockResolvedValue([]),
        aggregate: jest.fn().mockResolvedValue({ _max: { sortOrder: 2 } }),
        create: jest.fn().mockImplementation(({ data }) => Promise.resolve(data)),
        delete: jest.fn().mockResolvedValue({}),
      },
      brandMenuGroup: {
        count: jest.fn().mockResolvedValue(2),
        findMany: jest.fn().mockResolvedValue([{ id: 'premium' }]),
      },
      brandMenuEntry: {
        count: jest.fn().mockResolvedValue(3),
        deleteMany: jest.fn().mockResolvedValue({}),
        createMany: jest.fn().mockResolvedValue({}),
      },
      product: {
        count: jest.fn().mockResolvedValue(0),
      },
      $transaction: jest.fn().mockImplementation((arg) =>
        typeof arg === 'function' ? arg({ brandMenuEntry: { deleteMany: jest.fn(), createMany: jest.fn() } }) : Promise.all(arg),
      ),
    });

    it('rejects reserved "brands" slug on createCategory', async () => {
      const prisma: any = makePrisma();
      const service = new CategoryService(prisma);

      await expect(
        service.createCategory({ name: { en: 'Brands' } }),
      ).rejects.toThrow(BadRequestException);
    });

    it('blocks deleting a category that still has subcategories', async () => {
      const prisma: any = makePrisma();
      prisma.category.findUnique.mockResolvedValue({
        id: 'makeup',
        _count: { children: 4 },
      });
      const service = new CategoryService(prisma);

      await expect(service.deleteCategory('makeup')).rejects.toThrow(ConflictException);
      expect(prisma.category.delete).not.toHaveBeenCalled();
    });

    it('blocks deleting a category that still has products assigned', async () => {
      const prisma: any = makePrisma();
      prisma.category.findUnique.mockResolvedValue({
        id: 'womens_perfume',
        _count: { children: 0 },
      });
      prisma.product.count.mockResolvedValue(12);
      const service = new CategoryService(prisma);

      await expect(service.deleteCategory('womens_perfume')).rejects.toThrow(ConflictException);
      expect(prisma.category.delete).not.toHaveBeenCalled();
    });

    it('enforces max 3 levels (blocks adding a child under a level-3 node)', async () => {
      const prisma: any = makePrisma();
      prisma.category.findUnique
        .mockResolvedValueOnce({ id: 'lipstick', parentId: 'lips' }) // parent exists
        .mockResolvedValueOnce({ parentId: 'lips' }) // depth 1 -> 2
        .mockResolvedValueOnce({ parentId: 'makeup' }) // depth 2 -> 3
        .mockResolvedValueOnce({ parentId: null }); // root

      const service = new CategoryService(prisma);
      await expect(
        service.createCategory({ parentId: 'lipstick', name: { en: 'Matte Liquid' } }),
      ).rejects.toThrow(BadRequestException);
    });

    it('deduplicates brand names case-insensitively and strips invalid groupIds on saveBrandsMenu', async () => {
      const prisma: any = makePrisma();
      const createMany = jest.fn().mockResolvedValue({ count: 2 });
      const deleteMany = jest.fn().mockResolvedValue({ count: 0 });
      prisma.$transaction.mockImplementation((cb: any) =>
        cb({ brandMenuEntry: { deleteMany, createMany } }),
      );

      const service = new CategoryService(prisma);
      const res = await service.saveBrandsMenu({
        entries: [
          { brandName: 'VERSACE', groupId: 'premium', sortOrder: 0, isVisible: true },
          { brandName: 'versace', groupId: 'nonexistent', sortOrder: 1, isVisible: true },
          { brandName: 'LANVIN', groupId: 'nonexistent', sortOrder: 2, isVisible: false },
        ],
      });

      expect(res).toEqual({ savedCount: 2, visibleCount: 1 });
      expect(createMany).toHaveBeenCalledWith({
        data: [
          { brandName: 'versace', groupId: null, sortOrder: 1, isVisible: true },
          { brandName: 'LANVIN', groupId: null, sortOrder: 2, isVisible: false },
        ],
      });
    });
  });
});
