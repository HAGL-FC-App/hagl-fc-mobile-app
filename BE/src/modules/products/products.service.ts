import {
  BadRequestException,
  ConflictException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import {
  Prisma,
  ProductStatus,
  UserStatus,
  VariantStatus,
} from '@prisma/client';
import { PrismaService } from '../../prisma/prisma.service.js';
import {
  CreateProductCategoryDto,
  CreateProductDto,
  CreateProductImageDto,
  CreateProductVariantDto,
  ProductVariantInputDto,
  UpdateProductCategoryDto,
  UpdateProductDto,
  UpdateProductVariantDto,
} from './dto/product.dto.js';

const publicProductInclude = {
  category: { select: { id: true, name: true, slug: true } },
  images: { orderBy: [{ sortOrder: 'asc' }, { id: 'asc' }] },
  variants: {
    where: { status: VariantStatus.ACTIVE },
    orderBy: { sku: 'asc' },
  },
} satisfies Prisma.ProductInclude;

const adminProductInclude = {
  category: { select: { id: true, name: true, slug: true } },
  images: { orderBy: [{ sortOrder: 'asc' }, { id: 'asc' }] },
  variants: { orderBy: { sku: 'asc' } },
} satisfies Prisma.ProductInclude;

export type ProductListQuery = {
  page?: string;
  limit?: string;
  categoryId?: string;
  search?: string;
  minPrice?: string;
  maxPrice?: string;
  sortBy?: string;
  order?: string;
  featured?: string;
};

export type AdminProductListQuery = {
  page?: string;
  limit?: string;
  categoryId?: string;
  status?: string;
  search?: string;
};

@Injectable()
export class ProductsService {
  constructor(private readonly prisma: PrismaService) {}

  // ==================== 2.11. Categories ====================

  listCategories() {
    return this.prisma.productCategory.findMany({
      where: { status: UserStatus.ACTIVE },
      orderBy: { name: 'asc' },
    });
  }

  async findPublicCategoryById(id: string) {
    const category = await this.prisma.productCategory.findFirst({
      where: { id, status: UserStatus.ACTIVE },
    });
    if (!category) {
      throw new NotFoundException('Category not found.');
    }
    return category;
  }

  listAdminCategories() {
    return this.prisma.productCategory.findMany({
      orderBy: { name: 'asc' },
    });
  }

  async createCategory(dto: CreateProductCategoryDto) {
    try {
      return await this.prisma.productCategory.create({
        data: {
          name: dto.name.trim(),
          slug: dto.slug.trim(),
          description: dto.description?.trim() || null,
          image: dto.image?.trim() || null,
          ...(dto.status ? { status: dto.status } : {}),
        },
      });
    } catch (error) {
      this.throwForCategoryWriteError(error);
    }
  }

  async updateCategory(id: string, dto: UpdateProductCategoryDto) {
    const data: Prisma.ProductCategoryUpdateInput = {
      ...(dto.name !== undefined ? { name: dto.name.trim() } : {}),
      ...(dto.slug !== undefined ? { slug: dto.slug.trim() } : {}),
      ...(dto.description !== undefined
        ? { description: dto.description.trim() || null }
        : {}),
      ...(dto.image !== undefined ? { image: dto.image.trim() || null } : {}),
      ...(dto.status !== undefined ? { status: dto.status } : {}),
    };

    try {
      if (Object.keys(data).length === 0) {
        const existing = await this.prisma.productCategory.findUnique({
          where: { id },
        });
        if (!existing) {
          throw new NotFoundException('Category not found.');
        }
        return existing;
      }

      return await this.prisma.productCategory.update({
        where: { id },
        data,
      });
    } catch (error) {
      this.throwForCategoryWriteError(error);
    }
  }

  async removeCategory(id: string): Promise<void> {
    try {
      await this.prisma.productCategory.delete({ where: { id } });
    } catch (error) {
      this.throwForCategoryWriteError(error);
    }
  }

  // ==================== 2.12. Products (Public) ====================

  listPublic(query: ProductListQuery) {
    const page = this.parsePositiveInteger(query.page, 1, 'page');
    const limit = this.parsePositiveInteger(query.limit, 20, 'limit');
    if (limit > 100) {
      throw new BadRequestException('limit cannot exceed 100.');
    }

    const minPrice = this.parseNonNegativeNumber(query.minPrice, 'minPrice');
    const maxPrice = this.parseNonNegativeNumber(query.maxPrice, 'maxPrice');
    if (
      minPrice !== undefined &&
      maxPrice !== undefined &&
      minPrice > maxPrice
    ) {
      throw new BadRequestException(
        'minPrice must be less than or equal to maxPrice.',
      );
    }

    let featured: boolean | undefined;
    if (query.featured !== undefined) {
      if (query.featured !== 'true' && query.featured !== 'false') {
        throw new BadRequestException('featured must be true or false.');
      }
      featured = query.featured === 'true';
    }

    const orderBy = this.buildProductOrderBy(query.sortBy, query.order);
    const search = query.search?.trim();
    const basePriceFilter =
      minPrice !== undefined || maxPrice !== undefined
        ? {
            ...(minPrice !== undefined ? { gte: minPrice } : {}),
            ...(maxPrice !== undefined ? { lte: maxPrice } : {}),
          }
        : undefined;

    return this.prisma.product.findMany({
      where: {
        status: { not: ProductStatus.DISCONTINUED },
        ...(query.categoryId ? { categoryId: query.categoryId } : {}),
        ...(featured !== undefined ? { isFeatured: featured } : {}),
        ...(basePriceFilter ? { basePrice: basePriceFilter } : {}),
        ...(search
          ? {
              OR: [
                { name: { contains: search, mode: 'insensitive' } },
                { description: { contains: search, mode: 'insensitive' } },
              ],
            }
          : {}),
      },
      include: publicProductInclude,
      orderBy,
      skip: (page - 1) * limit,
      take: limit,
    });
  }

  async findPublicById(id: string) {
    const product = await this.prisma.product.findFirst({
      where: { id, status: { not: ProductStatus.DISCONTINUED } },
      include: publicProductInclude,
    });
    if (!product) {
      throw new NotFoundException('Product not found.');
    }
    return product;
  }

  async getPublicVariants(productId: string) {
    await this.assertPublicProductExists(productId);
    return this.prisma.productVariant.findMany({
      where: { productId, status: VariantStatus.ACTIVE },
      orderBy: { sku: 'asc' },
    });
  }

  async getPublicImages(productId: string) {
    await this.assertPublicProductExists(productId);
    return this.prisma.productImage.findMany({
      where: { productId },
      orderBy: [{ sortOrder: 'asc' }, { id: 'asc' }],
    });
  }

  // ==================== 2.12. Products (Admin) ====================

  listAdmin(query: AdminProductListQuery = {}) {
    const hasPagination = query.page !== undefined || query.limit !== undefined;
    const page = this.parsePositiveInteger(query.page, 1, 'page');
    const limit = this.parsePositiveInteger(query.limit, 20, 'limit');
    if (limit > 100) {
      throw new BadRequestException('limit cannot exceed 100.');
    }

    const status = this.parseProductStatus(query.status);
    const search = query.search?.trim();

    return this.prisma.product.findMany({
      where: {
        ...(query.categoryId ? { categoryId: query.categoryId } : {}),
        ...(status ? { status } : {}),
        ...(search
          ? {
              OR: [
                { name: { contains: search, mode: 'insensitive' } },
                { slug: { contains: search, mode: 'insensitive' } },
              ],
            }
          : {}),
      },
      include: adminProductInclude,
      orderBy: { createdAt: 'desc' },
      ...(hasPagination ? { skip: (page - 1) * limit, take: limit } : {}),
    });
  }

  async create(dto: CreateProductDto) {
    const { images, variants, ...data } = dto;
    if (variants?.length) {
      this.assertNoDuplicateSkus(variants);
    }
    await this.assertCategoryExists(data.categoryId);

    try {
      return await this.prisma.product.create({
        data: {
          categoryId: data.categoryId,
          name: data.name.trim(),
          slug: data.slug.trim(),
          description: data.description?.trim() || null,
          basePrice: data.basePrice,
          thumbnail: data.thumbnail?.trim() || null,
          ...(data.status ? { status: data.status } : {}),
          ...(data.isFeatured !== undefined
            ? { isFeatured: data.isFeatured }
            : {}),
          ...(images?.length
            ? {
                images: {
                  create: images.map((imageUrl, idx) => ({
                    imageUrl: imageUrl.trim(),
                    sortOrder: idx,
                  })),
                },
              }
            : {}),
          ...(variants?.length
            ? {
                variants: {
                  create: variants.map((v) => ({
                    sku: v.sku.trim(),
                    size: v.size?.trim() || null,
                    color: v.color?.trim() || null,
                    price: v.price,
                    stock: v.stock,
                    status: v.status ?? VariantStatus.ACTIVE,
                  })),
                },
              }
            : {}),
        },
        include: adminProductInclude,
      });
    } catch (error) {
      this.throwForProductWriteError(error);
    }
  }

  async update(id: string, dto: UpdateProductDto) {
    const { images, variants, ...data } = dto;
    if (variants?.length) {
      this.assertNoDuplicateSkus(variants);
    }

    try {
      return await this.prisma.$transaction(async (tx) => {
        const existingProduct = await tx.product.findUnique({
          where: { id },
          select: { id: true },
        });
        if (!existingProduct) {
          throw new NotFoundException('Product not found.');
        }

        if (data.categoryId !== undefined) {
          const category = await tx.productCategory.findUnique({
            where: { id: data.categoryId },
            select: { id: true },
          });
          if (!category) {
            throw new NotFoundException('Category not found.');
          }
        }

        const scalarData: Prisma.ProductUncheckedUpdateInput = {
          ...(data.categoryId !== undefined
            ? { categoryId: data.categoryId }
            : {}),
          ...(data.name !== undefined ? { name: data.name.trim() } : {}),
          ...(data.slug !== undefined ? { slug: data.slug.trim() } : {}),
          ...(data.description !== undefined
            ? { description: data.description.trim() || null }
            : {}),
          ...(data.basePrice !== undefined
            ? { basePrice: data.basePrice }
            : {}),
          ...(data.thumbnail !== undefined
            ? { thumbnail: data.thumbnail.trim() || null }
            : {}),
          ...(data.status !== undefined ? { status: data.status } : {}),
          ...(data.isFeatured !== undefined
            ? { isFeatured: data.isFeatured }
            : {}),
        };

        if (Object.keys(scalarData).length > 0 || images !== undefined) {
          await tx.product.update({
            where: { id },
            data: {
              ...scalarData,
              ...(images !== undefined
                ? {
                    images: {
                      deleteMany: {},
                      create: images.map((imageUrl, idx) => ({
                        imageUrl: imageUrl.trim(),
                        sortOrder: idx,
                      })),
                    },
                  }
                : {}),
            },
          });
        }

        // Upsert variants thay vì deleteMany để không gãy khóa ngoại order_items / giỏ hàng
        if (variants !== undefined) {
          const existingVariants = await tx.productVariant.findMany({
            where: { productId: id },
            include: { _count: { select: { orderItems: true } } },
          });
          const byId = new Map(existingVariants.map((v) => [v.id, v]));
          const bySku = new Map(existingVariants.map((v) => [v.sku, v]));
          const keptIds = new Set<string>();

          for (const incoming of variants) {
            const sku = incoming.sku.trim();
            const matched =
              (incoming.id ? byId.get(incoming.id) : undefined) ??
              bySku.get(sku);

            if (matched) {
              await tx.productVariant.update({
                where: { id: matched.id },
                data: {
                  sku,
                  size: incoming.size?.trim() || null,
                  color: incoming.color?.trim() || null,
                  price: incoming.price,
                  stock: incoming.stock,
                  ...(incoming.status !== undefined
                    ? { status: incoming.status }
                    : {}),
                },
              });
              keptIds.add(matched.id);
            } else {
              await tx.productVariant.create({
                data: {
                  productId: id,
                  sku,
                  size: incoming.size?.trim() || null,
                  color: incoming.color?.trim() || null,
                  price: incoming.price,
                  stock: incoming.stock,
                  status: incoming.status ?? VariantStatus.ACTIVE,
                },
              });
            }
          }

          for (const existing of existingVariants) {
            if (keptIds.has(existing.id)) {
              continue;
            }
            if (existing._count.orderItems > 0) {
              await tx.productVariant.update({
                where: { id: existing.id },
                data: { status: VariantStatus.INACTIVE },
              });
            } else {
              await tx.productVariant.delete({ where: { id: existing.id } });
            }
          }
        }

        return tx.product.findUniqueOrThrow({
          where: { id },
          include: adminProductInclude,
        });
      });
    } catch (error) {
      this.throwForProductWriteError(error);
    }
  }

  async remove(id: string): Promise<void> {
    try {
      await this.prisma.product.delete({ where: { id } });
    } catch (error) {
      this.throwForProductWriteError(error);
    }
  }

  // ==================== 2.12. Product Variants (Admin) ====================

  async addVariant(productId: string, dto: CreateProductVariantDto) {
    await this.assertAdminProductExists(productId);
    try {
      return await this.prisma.productVariant.create({
        data: {
          productId,
          sku: dto.sku.trim(),
          size: dto.size?.trim() || null,
          color: dto.color?.trim() || null,
          price: dto.price,
          stock: dto.stock,
          status: dto.status ?? VariantStatus.ACTIVE,
        },
      });
    } catch (error) {
      this.throwForVariantWriteError(error);
    }
  }

  async updateVariant(
    productId: string,
    variantId: string,
    dto: UpdateProductVariantDto,
  ) {
    const existing = await this.prisma.productVariant.findFirst({
      where: { id: variantId, productId },
    });
    if (!existing) {
      throw new NotFoundException('Product variant not found.');
    }

    const data: Prisma.ProductVariantUpdateInput = {
      ...(dto.sku !== undefined ? { sku: dto.sku.trim() } : {}),
      ...(dto.size !== undefined ? { size: dto.size.trim() || null } : {}),
      ...(dto.color !== undefined ? { color: dto.color.trim() || null } : {}),
      ...(dto.price !== undefined ? { price: dto.price } : {}),
      ...(dto.stock !== undefined ? { stock: dto.stock } : {}),
      ...(dto.status !== undefined ? { status: dto.status } : {}),
    };

    if (Object.keys(data).length === 0) {
      return existing;
    }

    try {
      return await this.prisma.productVariant.update({
        where: { id: variantId },
        data,
      });
    } catch (error) {
      this.throwForVariantWriteError(error);
    }
  }

  async removeVariant(productId: string, variantId: string): Promise<void> {
    const existing = await this.prisma.productVariant.findFirst({
      where: { id: variantId, productId },
      select: { id: true },
    });
    if (!existing) {
      throw new NotFoundException('Product variant not found.');
    }

    try {
      await this.prisma.productVariant.delete({ where: { id: variantId } });
    } catch (error) {
      this.throwForVariantWriteError(error);
    }
  }

  // ==================== 2.12. Product Images (Admin) ====================

  async addImage(productId: string, dto: CreateProductImageDto) {
    await this.assertAdminProductExists(productId);
    let sortOrder = dto.sortOrder;
    if (sortOrder === undefined) {
      const aggregate = await this.prisma.productImage.aggregate({
        where: { productId },
        _max: { sortOrder: true },
      });
      sortOrder = (aggregate._max.sortOrder ?? -1) + 1;
    }

    return this.prisma.productImage.create({
      data: {
        productId,
        imageUrl: dto.imageUrl.trim(),
        sortOrder,
      },
    });
  }

  async removeImage(productId: string, imageId: string): Promise<void> {
    const { count } = await this.prisma.productImage.deleteMany({
      where: { id: imageId, productId },
    });
    if (count === 0) {
      throw new NotFoundException('Product image not found.');
    }
  }

  // ==================== Helpers ====================

  private async assertCategoryExists(categoryId: string): Promise<void> {
    const category = await this.prisma.productCategory.findUnique({
      where: { id: categoryId },
      select: { id: true },
    });
    if (!category) {
      throw new NotFoundException('Category not found.');
    }
  }

  private async assertPublicProductExists(productId: string): Promise<void> {
    const product = await this.prisma.product.findFirst({
      where: { id: productId, status: { not: ProductStatus.DISCONTINUED } },
      select: { id: true },
    });
    if (!product) {
      throw new NotFoundException('Product not found.');
    }
  }

  private async assertAdminProductExists(productId: string): Promise<void> {
    const product = await this.prisma.product.findUnique({
      where: { id: productId },
      select: { id: true },
    });
    if (!product) {
      throw new NotFoundException('Product not found.');
    }
  }

  private assertNoDuplicateSkus(variants: ProductVariantInputDto[]): void {
    const seen = new Set<string>();
    for (const variant of variants) {
      const sku = variant.sku.trim();
      if (seen.has(sku)) {
        throw new BadRequestException(
          `Duplicate SKU "${sku}" in variants payload.`,
        );
      }
      seen.add(sku);
    }
  }

  private buildProductOrderBy(
    sortBy?: string,
    order?: string,
  ): Prisma.ProductOrderByWithRelationInput[] {
    let direction: Prisma.SortOrder = 'desc';
    if (order !== undefined) {
      const normalized = order.trim().toLowerCase();
      if (normalized !== 'asc' && normalized !== 'desc') {
        throw new BadRequestException('order must be asc or desc.');
      }
      direction = normalized;
    }

    if (!sortBy) {
      return [{ isFeatured: 'desc' }, { createdAt: 'desc' }];
    }

    switch (sortBy) {
      case 'createdAt':
        return [{ createdAt: direction }, { id: 'asc' }];
      case 'basePrice':
      case 'price':
        return [{ basePrice: direction }, { id: 'asc' }];
      case 'name':
        return [{ name: direction }, { id: 'asc' }];
      case 'isFeatured':
        return [{ isFeatured: direction }, { createdAt: 'desc' }];
      default:
        throw new BadRequestException(
          'sortBy must be one of: createdAt, basePrice, price, name, isFeatured.',
        );
    }
  }

  private parsePositiveInteger(
    value: string | undefined,
    fallback: number,
    field: string,
  ): number {
    if (value === undefined) {
      return fallback;
    }
    const parsed = Number(value);
    if (!Number.isSafeInteger(parsed) || parsed < 1) {
      throw new BadRequestException(`${field} must be a positive integer.`);
    }
    return parsed;
  }

  private parseNonNegativeNumber(
    value: string | undefined,
    field: string,
  ): number | undefined {
    if (value === undefined || value.trim() === '') {
      return undefined;
    }
    const parsed = Number(value);
    if (!Number.isFinite(parsed) || parsed < 0) {
      throw new BadRequestException(
        `${field} must be a non-negative number.`,
      );
    }
    return parsed;
  }

  private parseProductStatus(
    value: string | undefined,
  ): ProductStatus | undefined {
    if (value === undefined) {
      return undefined;
    }
    const matched = Object.values(ProductStatus).find(
      (candidate) => candidate === value,
    );
    if (!matched) {
      throw new BadRequestException('status is invalid.');
    }
    return matched;
  }

  private throwForCategoryWriteError(error: unknown): never {
    if (error instanceof Prisma.PrismaClientKnownRequestError) {
      if (error.code === 'P2002') {
        throw new ConflictException({
          code: 'CATEGORY_DUPLICATE',
          message: 'A category with this slug already exists.',
        });
      }
      if (error.code === 'P2003') {
        throw new ConflictException({
          code: 'CATEGORY_IN_USE',
          message: 'This category contains products and cannot be deleted.',
        });
      }
      if (error.code === 'P2025') {
        throw new NotFoundException('Category not found.');
      }
    }
    throw error;
  }

  private throwForProductWriteError(error: unknown): never {
    if (error instanceof Prisma.PrismaClientKnownRequestError) {
      if (error.code === 'P2002') {
        throw new ConflictException({
          code: 'PRODUCT_DUPLICATE',
          message: 'A product slug or variant SKU already exists.',
        });
      }
      if (error.code === 'P2003') {
        throw new ConflictException({
          code: 'PRODUCT_IN_USE',
          message:
            'This product is referenced by existing orders and cannot be deleted. Set status to DISCONTINUED instead.',
        });
      }
      if (error.code === 'P2025') {
        throw new NotFoundException('Product not found.');
      }
    }
    throw error;
  }

  private throwForVariantWriteError(error: unknown): never {
    if (error instanceof Prisma.PrismaClientKnownRequestError) {
      if (error.code === 'P2002') {
        throw new ConflictException({
          code: 'VARIANT_SKU_DUPLICATE',
          message: 'A variant with this SKU already exists.',
        });
      }
      if (error.code === 'P2003') {
        throw new ConflictException({
          code: 'VARIANT_IN_USE',
          message:
            'This variant is referenced by existing orders and cannot be deleted. Set status to INACTIVE instead.',
        });
      }
      if (error.code === 'P2025') {
        throw new NotFoundException('Product variant not found.');
      }
    }
    throw error;
  }
}