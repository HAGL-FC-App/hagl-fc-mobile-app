import {
  BadRequestException,
  ConflictException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { Prisma, ProductStatus } from '@prisma/client';
import { PrismaService } from '../../prisma/prisma.service.js';
import {
  CreateAddressDto,
  UpdateAddressDto,
  UpdateAvatarDto,
  UpdateProfileDto,
} from './dto/user.dto.js';

const userSelect = {
  id: true,
  fullName: true,
  email: true,
  phone: true,
  avatar: true,
  role: true,
  createdAt: true,
} satisfies Prisma.UserSelect;

const favoriteInclude = {
  product: {
    include: {
      category: { select: { id: true, name: true, slug: true } },
      images: { orderBy: { sortOrder: 'asc' } },
      variants: { orderBy: { sku: 'asc' } },
    },
  },
} satisfies Prisma.UserFavoriteInclude;

@Injectable()
export class UsersService {
  constructor(private readonly prisma: PrismaService) {}

  // ==================== 2.8. User Profile ====================

  async getMe(userId: string) {
    const user = await this.prisma.user.findUnique({
      where: { id: userId },
      select: userSelect,
    });
    if (!user) {
      throw new NotFoundException('User not found.');
    }
    return user;
  }

  async updateProfile(userId: string, dto: UpdateProfileDto) {
    try {
      return await this.prisma.user.update({
        where: { id: userId },
        data: {
          ...(dto.fullName !== undefined ? { fullName: dto.fullName.trim() } : {}),
          ...(dto.email !== undefined
            ? { email: dto.email.trim().toLowerCase() }
            : {}),
          ...(dto.phone !== undefined ? { phone: dto.phone.trim() || null } : {}),
          ...(dto.avatar !== undefined ? { avatar: dto.avatar.trim() } : {}),
        },
        select: userSelect,
      });
    } catch (error) {
      if (error instanceof Prisma.PrismaClientKnownRequestError) {
        if (error.code === 'P2002') {
          throw new ConflictException(
            'An account with this email already exists.',
          );
        }
        if (error.code === 'P2025') {
          throw new NotFoundException('User not found.');
        }
      }
      throw error;
    }
  }

  async updateAvatar(userId: string, dto: UpdateAvatarDto) {
    try {
      return await this.prisma.user.update({
        where: { id: userId },
        data: { avatar: dto.avatar.trim() },
        select: userSelect,
      });
    } catch (error) {
      if (
        error instanceof Prisma.PrismaClientKnownRequestError &&
        error.code === 'P2025'
      ) {
        throw new NotFoundException('User not found.');
      }
      throw error;
    }
  }

  // ==================== 2.9. User Addresses ====================

  listAddresses(userId: string) {
    return this.prisma.userAddress.findMany({
      where: { userId },
      orderBy: [{ isDefault: 'desc' }, { id: 'asc' }],
    });
  }

  async getAddressById(userId: string, id: string) {
    const address = await this.prisma.userAddress.findFirst({
      where: { id, userId },
    });
    if (!address) {
      throw new NotFoundException('Address not found.');
    }
    return address;
  }

  createAddress(userId: string, dto: CreateAddressDto) {
    return this.prisma.$transaction(async (tx) => {
      const existingCount = await tx.userAddress.count({ where: { userId } });
      const shouldBeDefault =
        existingCount === 0 ? true : (dto.isDefault ?? false);

      if (shouldBeDefault) {
        await tx.userAddress.updateMany({
          where: { userId, isDefault: true },
          data: { isDefault: false },
        });
      }

      return tx.userAddress.create({
        data: {
          userId,
          recipientName: dto.recipientName.trim(),
          phone: dto.phone.trim(),
          province: dto.province.trim(),
          district: dto.district.trim(),
          ward: dto.ward.trim(),
          addressDetail: dto.addressDetail.trim(),
          isDefault: shouldBeDefault,
        },
      });
    });
  }

  updateAddress(userId: string, id: string, dto: UpdateAddressDto) {
    return this.prisma.$transaction(async (tx) => {
      const existing = await tx.userAddress.findFirst({
        where: { id, userId },
      });
      if (!existing) {
        throw new NotFoundException('Address not found.');
      }

      if (dto.isDefault === true) {
        await tx.userAddress.updateMany({
          where: { userId, isDefault: true, id: { not: id } },
          data: { isDefault: false },
        });
      }

      const data: Prisma.UserAddressUpdateInput = {
        ...(dto.recipientName !== undefined
          ? { recipientName: dto.recipientName.trim() }
          : {}),
        ...(dto.phone !== undefined ? { phone: dto.phone.trim() } : {}),
        ...(dto.province !== undefined ? { province: dto.province.trim() } : {}),
        ...(dto.district !== undefined ? { district: dto.district.trim() } : {}),
        ...(dto.ward !== undefined ? { ward: dto.ward.trim() } : {}),
        ...(dto.addressDetail !== undefined
          ? { addressDetail: dto.addressDetail.trim() }
          : {}),
        ...(dto.isDefault !== undefined ? { isDefault: dto.isDefault } : {}),
      };

      if (Object.keys(data).length === 0) {
        return existing;
      }

      return tx.userAddress.update({
        where: { id },
        data,
      });
    });
  }

  async removeAddress(userId: string, id: string): Promise<void> {
    await this.prisma.$transaction(async (tx) => {
      const existing = await tx.userAddress.findFirst({
        where: { id, userId },
      });
      if (!existing) {
        throw new NotFoundException('Address not found.');
      }

      await tx.userAddress.delete({ where: { id } });

      if (existing.isDefault) {
        const nextDefault = await tx.userAddress.findFirst({
          where: { userId },
          orderBy: { id: 'asc' },
        });
        if (nextDefault) {
          await tx.userAddress.update({
            where: { id: nextDefault.id },
            data: { isDefault: true },
          });
        }
      }
    });
  }

  setDefaultAddress(userId: string, id: string) {
    return this.prisma.$transaction(async (tx) => {
      const existing = await tx.userAddress.findFirst({
        where: { id, userId },
      });
      if (!existing) {
        throw new NotFoundException('Address not found.');
      }

      await tx.userAddress.updateMany({
        where: { userId, isDefault: true, id: { not: id } },
        data: { isDefault: false },
      });

      return tx.userAddress.update({
        where: { id },
        data: { isDefault: true },
      });
    });
  }

  // ==================== 2.10. Favorites ====================

  listFavorites(userId: string, query: { page?: string; limit?: string } = {}) {
    const page = this.parsePositiveInteger(query.page, 1, 'page');
    const limit = this.parsePositiveInteger(query.limit, 20, 'limit');
    if (limit > 100) {
      throw new BadRequestException('limit cannot exceed 100.');
    }

    return this.prisma.userFavorite.findMany({
      where: { userId },
      include: favoriteInclude,
      orderBy: { createdAt: 'desc' },
      skip: (page - 1) * limit,
      take: limit,
    });
  }

  async addFavorite(userId: string, productId: string) {
    const product = await this.prisma.product.findFirst({
      where: { id: productId, status: { not: ProductStatus.DISCONTINUED } },
      select: { id: true },
    });
    if (!product) {
      throw new NotFoundException('Product not found.');
    }

    try {
      return await this.prisma.userFavorite.upsert({
        where: { userId_productId: { userId, productId } },
        create: { userId, productId },
        update: {},
        include: favoriteInclude,
      });
    } catch (error) {
      if (error instanceof Prisma.PrismaClientKnownRequestError) {
        if (error.code === 'P2002') {
          return this.prisma.userFavorite.findUniqueOrThrow({
            where: { userId_productId: { userId, productId } },
            include: favoriteInclude,
          });
        }
        if (error.code === 'P2003') {
          throw new NotFoundException('Product not found.');
        }
      }
      throw error;
    }
  }

  async removeFavorite(userId: string, productId: string): Promise<void> {
    const { count } = await this.prisma.userFavorite.deleteMany({
      where: { userId, productId },
    });
    if (count === 0) {
      throw new NotFoundException('Favorite product not found.');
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
}