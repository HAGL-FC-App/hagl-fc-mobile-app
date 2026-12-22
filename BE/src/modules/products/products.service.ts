import {
  ConflictException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { Prisma, ProductStatus } from '@prisma/client';
import { PrismaService } from '../../prisma/prisma.service.js';
import {
  CreateProductCategoryDto,
  CreateProductDto,
  UpdateProductDto,
} from './dto/product.dto.js';

const productInclude = {
  category: { select: { id: true, name: true, slug: true } },
  images: { orderBy: { sortOrder: 'asc' } },
  variants: { orderBy: { sku: 'asc' } },
} satisfies Prisma.ProductInclude;

@Injectable()
export class ProductsService {
  constructor(private readonly prisma: PrismaService) {}

  listCategories() {
    return this.prisma.productCategory.findMany({
      orderBy: { name: 'asc' },
    });
  }

  async createCategory(dto: CreateProductCategoryDto) {
    try {
      return await this.prisma.productCategory.create({ data: dto });
    } catch (error) {
      this.throwForWriteError(error);
    }
  }

  listPublic(query: { categoryId?: string; search?: string }) {
    const search = query.search?.trim();
    return this.prisma.product.findMany({
      where: {
        status: { not: ProductStatus.DISCONTINUED },
        ...(query.categoryId ? { categoryId: query.categoryId } : {}),
        ...(search
          ? {
              OR: [
                { name: { contains: search, mode: 'insensitive' } },
                { description: { contains: search, mode: 'insensitive' } },
              ],
            }
          : {}),
      },
      include: productInclude,
      orderBy: [{ isFeatured: 'desc' }, { createdAt: 'desc' }],
    });
  }

  async findPublicById(id: string) {
    const product = await this.prisma.product.findFirst({
      where: { id, status: { not: ProductStatus.DISCONTINUED } },
      include: productInclude,
    });
    if (!product) {
      throw new NotFoundException('Product not found.');
    }
    return product;
  }

  listAdmin() {
    return this.prisma.product.findMany({
      include: productInclude,
      orderBy: { createdAt: 'desc' },
    });
  }

  async create(dto: CreateProductDto) {
    const { images, variants, ...data } = dto;
    try {
      return await this.prisma.product.create({
        data: {
          ...data,
          ...(images?.length
            ? {
                images: {
                  create: images.map((imageUrl, idx) => ({
                    imageUrl,
                    sortOrder: idx,
                  })),
                },
              }
            : {}),
          ...(variants?.length
            ? {
                variants: {
                  create: variants.map((v) => ({
                    sku: v.sku,
                    size: v.size ?? null,
                    color: v.color ?? null,
                    price: v.price,
                    stock: v.stock,
                  })),
                },
              }
            : {}),
        },
        include: productInclude,
      });
    } catch (error) {
      this.throwForWriteError(error);
    }
  }

  async update(id: string, dto: UpdateProductDto) {
    const { images, variants, ...data } = dto;
    try {
      return await this.prisma.product.update({
        where: { id },
        data: {
          ...data,
          ...(images
            ? {
                images: {
                  deleteMany: {},
                  create: images.map((imageUrl, idx) => ({
                    imageUrl,
                    sortOrder: idx,
                  })),
                },
              }
            : {}),
          ...(variants
            ? {
                variants: {
                  deleteMany: {},
                  create: variants.map((v) => ({
                    sku: v.sku,
                    size: v.size ?? null,
                    color: v.color ?? null,
                    price: v.price,
                    stock: v.stock,
                  })),
                },
              }
            : {}),
        },
        include: productInclude,
      });
    } catch (error) {
      this.throwForWriteError(error);
    }
  }

  async remove(id: string) {
    try {
      await this.prisma.product.delete({ where: { id } });
    } catch (error) {
      this.throwForWriteError(error);
    }
  }

  private throwForWriteError(error: unknown): never {
    if (error instanceof Prisma.PrismaClientKnownRequestError) {
      if (error.code === 'P2002') {
        throw new ConflictException(
          'A product, category, or SKU with this unique value already exists.',
        );
      }
      if (error.code === 'P2003') {
        throw new ConflictException(
          'This product is referenced by existing orders and cannot be deleted.',
        );
      }
      if (error.code === 'P2025') {
        throw new NotFoundException('Product not found.');
      }
    }
    throw error;
  }
}
