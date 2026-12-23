import {
  BadRequestException,
  ConflictException,
  NotFoundException,
} from '@nestjs/common';
import {
  Prisma,
  ProductStatus,
  UserStatus,
  VariantStatus,
} from '@prisma/client';
import type { PrismaService } from '../../prisma/prisma.service.js';
import { ProductsService } from './products.service.js';

function createPrismaError(code: string): Prisma.PrismaClientKnownRequestError {
  return new Prisma.PrismaClientKnownRequestError('Prisma error', {
    code,
    clientVersion: '6.19.1',
  });
}

function createPrismaMock() {
  const tx = {
    product: {
      findUnique: vi.fn(),
      update: vi.fn(),
      findUniqueOrThrow: vi.fn(),
    },
    productCategory: {
      findUnique: vi.fn(),
    },
    productVariant: {
      findMany: vi.fn(),
      update: vi.fn(),
      create: vi.fn(),
      delete: vi.fn(),
    },
  };
  const prisma = {
    $transaction: vi.fn(async (fn: (client: typeof tx) => unknown) => fn(tx)),
    productCategory: {
      findMany: vi.fn(),
      findFirst: vi.fn(),
      findUnique: vi.fn(),
      create: vi.fn(),
      update: vi.fn(),
      delete: vi.fn(),
    },
    product: {
      findMany: vi.fn(),
      findFirst: vi.fn(),
      findUnique: vi.fn(),
      create: vi.fn(),
      delete: vi.fn(),
    },
    productVariant: {
      findMany: vi.fn(),
      findFirst: vi.fn(),
      create: vi.fn(),
      update: vi.fn(),
      delete: vi.fn(),
    },
    productImage: {
      findMany: vi.fn(),
      aggregate: vi.fn(),
      create: vi.fn(),
      deleteMany: vi.fn(),
    },
  };

  return { prisma, tx };
}

function createService() {
  const { prisma, tx } = createPrismaMock();
  const service = new ProductsService(prisma as unknown as PrismaService);
  return { service, prisma, tx };
}

async function expectConflictCode(
  promise: Promise<unknown>,
  expectedCode: string,
) {
  try {
    await promise;
    expect.unreachable(`Expected ConflictException (${expectedCode})`);
  } catch (error) {
    expect(error).toBeInstanceOf(ConflictException);
    expect((error as ConflictException).getResponse()).toMatchObject({
      code: expectedCode,
    });
  }
}

describe('ProductsService', () => {
  describe('categories (2.11)', () => {
    it('lists only ACTIVE categories for public endpoints', async () => {
      const { service, prisma } = createService();
      prisma.productCategory.findMany.mockResolvedValue([]);

      await service.listCategories();

      expect(prisma.productCategory.findMany).toHaveBeenCalledWith({
        where: { status: UserStatus.ACTIVE },
        orderBy: { name: 'asc' },
      });
    });

    it('maps P2002 on createCategory to CATEGORY_DUPLICATE', async () => {
      const { service, prisma } = createService();
      prisma.productCategory.create.mockRejectedValue(
        createPrismaError('P2002'),
      );

      await expectConflictCode(
        service.createCategory({ name: 'Áo đấu', slug: 'ao-dau' }),
        'CATEGORY_DUPLICATE',
      );
    });

    it('maps P2003 on removeCategory to CATEGORY_IN_USE', async () => {
      const { service, prisma } = createService();
      prisma.productCategory.delete.mockRejectedValue(
        createPrismaError('P2003'),
      );

      await expectConflictCode(
        service.removeCategory('cat-1'),
        'CATEGORY_IN_USE',
      );
    });

    it('throws NotFoundException when updating a missing category with empty payload', async () => {
      const { service, prisma } = createService();
      prisma.productCategory.findUnique.mockResolvedValue(null);

      await expect(service.updateCategory('missing', {})).rejects.toBeInstanceOf(
        NotFoundException,
      );
    });
  });

  describe('products listing & details (2.12)', () => {
    it('applies pagination, price range, search, featured filter and sort whitelist', async () => {
      const { service, prisma } = createService();
      prisma.product.findMany.mockResolvedValue([]);

      await service.listPublic({
        page: '2',
        limit: '10',
        categoryId: 'cat-1',
        search: '  HAGL  ',
        minPrice: '200000',
        maxPrice: '700000',
        featured: 'true',
        sortBy: 'price',
        order: 'asc',
      });

      expect(prisma.product.findMany).toHaveBeenCalledWith(
        expect.objectContaining({
          where: {
            status: { not: ProductStatus.DISCONTINUED },
            categoryId: 'cat-1',
            isFeatured: true,
            basePrice: { gte: 200000, lte: 700000 },
            OR: [
              { name: { contains: 'HAGL', mode: 'insensitive' } },
              { description: { contains: 'HAGL', mode: 'insensitive' } },
            ],
          },
          orderBy: [{ basePrice: 'asc' }, { id: 'asc' }],
          skip: 10,
          take: 10,
        }),
      );
    });

    it('rejects invalid price range, sortBy, order, featured, and limit', () => {
      const { service } = createService();

      expect(() =>
        service.listPublic({ minPrice: '500000', maxPrice: '100000' }),
      ).toThrow(BadRequestException);
      expect(() => service.listPublic({ sortBy: 'passwordHash' })).toThrow(
        BadRequestException,
      );
      expect(() => service.listPublic({ order: 'sideways' })).toThrow(
        BadRequestException,
      );
      expect(() => service.listPublic({ featured: 'yes' })).toThrow(
        BadRequestException,
      );
      expect(() => service.listPublic({ limit: '200' })).toThrow(
        BadRequestException,
      );
    });

    it('throws NotFoundException on getPublicVariants when product is discontinued or missing', async () => {
      const { service, prisma } = createService();
      prisma.product.findFirst.mockResolvedValue(null);

      await expect(service.getPublicVariants('prod-x')).rejects.toBeInstanceOf(
        NotFoundException,
      );
      expect(prisma.productVariant.findMany).not.toHaveBeenCalled();
    });
  });

  describe('products mutations (2.12 Admin)', () => {
    it('rejects duplicate SKUs before hitting the database on create', async () => {
      const { service, prisma } = createService();

      await expect(
        service.create({
          categoryId: 'cat-1',
          name: 'Áo đấu',
          slug: 'ao-dau',
          basePrice: 650000,
          variants: [
            { sku: 'DUP-1', price: 650000, stock: 5 },
            { sku: ' DUP-1 ', price: 650000, stock: 3 },
          ],
        }),
      ).rejects.toBeInstanceOf(BadRequestException);

      expect(prisma.product.create).not.toHaveBeenCalled();
    });

    it('upserts variants without deleteMany and soft-deactivates ordered variants', async () => {
      const { service, tx } = createService();
      tx.product.findUnique.mockResolvedValue({ id: 'prod-1' });
      tx.productVariant.findMany.mockResolvedValue([
        { id: 'v-keep', sku: 'SKU-M', _count: { orderItems: 1 } },
        { id: 'v-ordered', sku: 'SKU-S', _count: { orderItems: 2 } },
        { id: 'v-unused', sku: 'SKU-XL', _count: { orderItems: 0 } },
      ]);
      tx.product.findUniqueOrThrow.mockResolvedValue({ id: 'prod-1' });

      await service.update('prod-1', {
        variants: [
          { id: 'v-keep', sku: 'SKU-M', size: 'M', price: 690000, stock: 20 },
          { sku: 'SKU-L', size: 'L', price: 690000, stock: 10 },
        ],
      });

      expect(tx.productVariant.update).toHaveBeenCalledWith({
        where: { id: 'v-keep' },
        data: {
          sku: 'SKU-M',
          size: 'M',
          color: null,
          price: 690000,
          stock: 20,
        },
      });
      expect(tx.productVariant.create).toHaveBeenCalledWith({
        data: {
          productId: 'prod-1',
          sku: 'SKU-L',
          size: 'L',
          color: null,
          price: 690000,
          stock: 10,
          status: VariantStatus.ACTIVE,
        },
      });
      expect(tx.productVariant.update).toHaveBeenCalledWith({
        where: { id: 'v-ordered' },
        data: { status: VariantStatus.INACTIVE },
      });
      expect(tx.productVariant.delete).toHaveBeenCalledWith({
        where: { id: 'v-unused' },
      });
    });

    it('maps P2003 on remove to PRODUCT_IN_USE', async () => {
      const { service, prisma } = createService();
      prisma.product.delete.mockRejectedValue(createPrismaError('P2003'));

      await expectConflictCode(service.remove('prod-1'), 'PRODUCT_IN_USE');
    });
  });

  describe('variants & images (2.12 Admin)', () => {
    it('maps duplicate variant SKU to VARIANT_SKU_DUPLICATE', async () => {
      const { service, prisma } = createService();
      prisma.product.findUnique.mockResolvedValue({ id: 'prod-1' });
      prisma.productVariant.create.mockRejectedValue(
        createPrismaError('P2002'),
      );

      await expectConflictCode(
        service.addVariant('prod-1', { sku: 'SKU-M', price: 650000, stock: 5 }),
        'VARIANT_SKU_DUPLICATE',
      );
    });

    it('auto-increments sortOrder when adding a product image without sortOrder', async () => {
      const { service, prisma } = createService();
      prisma.product.findUnique.mockResolvedValue({ id: 'prod-1' });
      prisma.productImage.aggregate.mockResolvedValue({
        _max: { sortOrder: 2 },
      });
      prisma.productImage.create.mockResolvedValue({
        id: 'img-4',
        sortOrder: 3,
      });

      const result = await service.addImage('prod-1', {
        imageUrl: 'https://cdn.example.com/4.png',
      });

      expect(result.sortOrder).toBe(3);
      expect(prisma.productImage.create).toHaveBeenCalledWith({
        data: {
          productId: 'prod-1',
          imageUrl: 'https://cdn.example.com/4.png',
          sortOrder: 3,
        },
      });
    });

    it('throws NotFoundException when deleting a missing image', async () => {
      const { service, prisma } = createService();
      prisma.productImage.deleteMany.mockResolvedValue({ count: 0 });

      await expect(
        service.removeImage('prod-1', 'img-missing'),
      ).rejects.toBeInstanceOf(NotFoundException);
    });
  });
});