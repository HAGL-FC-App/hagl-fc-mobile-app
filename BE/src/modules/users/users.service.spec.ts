import {
  BadRequestException,
  ConflictException,
  NotFoundException,
} from '@nestjs/common';
import { Prisma, ProductStatus } from '@prisma/client';
import type { PrismaService } from '../../prisma/prisma.service.js';
import { UsersService } from './users.service.js';

function createPrismaError(
  code: string,
  meta?: Record<string, unknown>,
): Prisma.PrismaClientKnownRequestError {
  return new Prisma.PrismaClientKnownRequestError('Prisma error', {
    code,
    clientVersion: '6.19.1',
    ...(meta ? { meta } : {}),
  });
}

function createPrismaMock() {
  const tx = {
    userAddress: {
      count: vi.fn(),
      findFirst: vi.fn(),
      create: vi.fn(),
      update: vi.fn(),
      updateMany: vi.fn(),
      delete: vi.fn(),
    },
  };
  const prisma = {
    $transaction: vi.fn(async (fn: (client: typeof tx) => unknown) => fn(tx)),
    user: {
      findUnique: vi.fn(),
      update: vi.fn(),
    },
    userAddress: {
      findMany: vi.fn(),
      findFirst: vi.fn(),
    },
    product: {
      findFirst: vi.fn(),
    },
    userFavorite: {
      findMany: vi.fn(),
      upsert: vi.fn(),
      findUniqueOrThrow: vi.fn(),
      deleteMany: vi.fn(),
    },
  };

  return { prisma, tx };
}

function createService() {
  const { prisma, tx } = createPrismaMock();
  const service = new UsersService(prisma as unknown as PrismaService);
  return { service, prisma, tx };
}

describe('UsersService', () => {
  describe('profile (2.8)', () => {
    it('returns the current user without passwordHash', async () => {
      const { service, prisma } = createService();
      const user = {
        id: 'user-1',
        fullName: 'Nguyen Van A',
        email: 'a@haglfc.vn',
        phone: '0901234567',
        avatar: null,
        role: 'USER',
        createdAt: new Date('2026-01-01T00:00:00.000Z'),
      };
      prisma.user.findUnique.mockResolvedValue(user);

      const result = await service.getMe('user-1');

      expect(result).toEqual(user);
      expect(prisma.user.findUnique).toHaveBeenCalledWith({
        where: { id: 'user-1' },
        select: {
          id: true,
          fullName: true,
          email: true,
          phone: true,
          avatar: true,
          role: true,
          createdAt: true,
        },
      });
    });

    it('throws NotFoundException when user does not exist', async () => {
      const { service, prisma } = createService();
      prisma.user.findUnique.mockResolvedValue(null);

      await expect(service.getMe('missing')).rejects.toBeInstanceOf(
        NotFoundException,
      );
    });

    it('normalizes fields and maps P2002 to ConflictException on updateProfile', async () => {
      const { service, prisma } = createService();
      prisma.user.update.mockRejectedValueOnce(createPrismaError('P2002'));

      await expect(
        service.updateProfile('user-1', {
          fullName: '  Tran B  ',
          email: '  B@HAGLFC.VN ',
          phone: '   ',
        }),
      ).rejects.toBeInstanceOf(ConflictException);

      expect(prisma.user.update).toHaveBeenCalledWith(
        expect.objectContaining({
          where: { id: 'user-1' },
          data: {
            fullName: 'Tran B',
            email: 'b@haglfc.vn',
            phone: null,
          },
        }),
      );
    });

    it('updates avatar URL and maps P2025 to NotFoundException', async () => {
      const { service, prisma } = createService();
      prisma.user.update.mockResolvedValueOnce({
        id: 'user-1',
        avatar: 'https://cdn.example.com/a.png',
      });

      const updated = await service.updateAvatar('user-1', {
        avatar: '  https://cdn.example.com/a.png  ',
      });

      expect(updated.avatar).toBe('https://cdn.example.com/a.png');
      expect(prisma.user.update).toHaveBeenCalledWith(
        expect.objectContaining({
          where: { id: 'user-1' },
          data: { avatar: 'https://cdn.example.com/a.png' },
        }),
      );

      prisma.user.update.mockRejectedValueOnce(createPrismaError('P2025'));
      await expect(
        service.updateAvatar('missing', {
          avatar: 'https://cdn.example.com/a.png',
        }),
      ).rejects.toBeInstanceOf(NotFoundException);
    });
  });

  describe('addresses (2.9)', () => {
    it('forces the first address to be default inside a transaction', async () => {
      const { service, tx } = createService();
      tx.userAddress.count.mockResolvedValue(0);
      tx.userAddress.create.mockResolvedValue({ id: 'addr-1', isDefault: true });

      const result = await service.createAddress('user-1', {
        recipientName: '  Nguyen A ',
        phone: '0901234567',
        province: 'Gia Lai',
        district: 'Pleiku',
        ward: 'Hoa Lu',
        addressDetail: '01 Quang Trung',
        isDefault: false,
      });

      expect(result.isDefault).toBe(true);
      expect(tx.userAddress.updateMany).toHaveBeenCalledWith({
        where: { userId: 'user-1', isDefault: true },
        data: { isDefault: false },
      });
      expect(tx.userAddress.create).toHaveBeenCalledWith({
        data: expect.objectContaining({
          userId: 'user-1',
          recipientName: 'Nguyen A',
          isDefault: true,
        }),
      });
    });

    it('returns existing address without calling update when payload is empty', async () => {
      const { service, tx } = createService();
      const existing = { id: 'addr-1', userId: 'user-1', isDefault: false };
      tx.userAddress.findFirst.mockResolvedValue(existing);

      const result = await service.updateAddress('user-1', 'addr-1', {});

      expect(result).toBe(existing);
      expect(tx.userAddress.update).not.toHaveBeenCalled();
    });

    it('promotes the next address to default when deleting the default address', async () => {
      const { service, tx } = createService();
      tx.userAddress.findFirst
        .mockResolvedValueOnce({
          id: 'addr-1',
          userId: 'user-1',
          isDefault: true,
        })
        .mockResolvedValueOnce({ id: 'addr-2' });

      await service.removeAddress('user-1', 'addr-1');

      expect(tx.userAddress.delete).toHaveBeenCalledWith({
        where: { id: 'addr-1' },
      });
      expect(tx.userAddress.update).toHaveBeenCalledWith({
        where: { id: 'addr-2' },
        data: { isDefault: true },
      });
    });

    it('unsets previous default before setting a new default address', async () => {
      const { service, tx } = createService();
      tx.userAddress.findFirst.mockResolvedValue({
        id: 'addr-2',
        userId: 'user-1',
        isDefault: false,
      });
      tx.userAddress.update.mockResolvedValue({
        id: 'addr-2',
        userId: 'user-1',
        isDefault: true,
      });

      const result = await service.setDefaultAddress('user-1', 'addr-2');

      expect(result.isDefault).toBe(true);
      expect(tx.userAddress.updateMany).toHaveBeenCalledWith({
        where: { userId: 'user-1', isDefault: true, id: { not: 'addr-2' } },
        data: { isDefault: false },
      });
      expect(tx.userAddress.update).toHaveBeenCalledWith({
        where: { id: 'addr-2' },
        data: { isDefault: true },
      });
    });

    it('throws NotFoundException when accessing another user address', async () => {
      const { service, prisma } = createService();
      prisma.userAddress.findFirst.mockResolvedValue(null);

      await expect(
        service.getAddressById('user-1', 'addr-of-user-2'),
      ).rejects.toBeInstanceOf(NotFoundException);
    });
  });

  describe('favorites (2.10)', () => {
    it('validates pagination on listFavorites', async () => {
      const { service, prisma } = createService();
      prisma.userFavorite.findMany.mockResolvedValue([]);

      await service.listFavorites('user-1', { page: '2', limit: '5' });

      expect(prisma.userFavorite.findMany).toHaveBeenCalledWith(
        expect.objectContaining({
          where: { userId: 'user-1' },
          skip: 5,
          take: 5,
        }),
      );
      expect(() => service.listFavorites('user-1', { limit: '101' })).toThrow(
        BadRequestException,
      );
      expect(() => service.listFavorites('user-1', { page: '0' })).toThrow(
        BadRequestException,
      );
    });

    it('rejects adding a missing or discontinued product to favorites', async () => {
      const { service, prisma } = createService();
      prisma.product.findFirst.mockResolvedValue(null);

      await expect(
        service.addFavorite('user-1', 'prod-discontinued'),
      ).rejects.toBeInstanceOf(NotFoundException);

      expect(prisma.product.findFirst).toHaveBeenCalledWith({
        where: {
          id: 'prod-discontinued',
          status: { not: ProductStatus.DISCONTINUED },
        },
        select: { id: true },
      });
      expect(prisma.userFavorite.upsert).not.toHaveBeenCalled();
    });

    it('returns existing favorite idempotently when upsert hits P2002', async () => {
      const { service, prisma } = createService();
      const favorite = { id: 'fav-1', userId: 'user-1', productId: 'prod-1' };
      prisma.product.findFirst.mockResolvedValue({ id: 'prod-1' });
      prisma.userFavorite.upsert.mockRejectedValue(createPrismaError('P2002'));
      prisma.userFavorite.findUniqueOrThrow.mockResolvedValue(favorite);

      const result = await service.addFavorite('user-1', 'prod-1');

      expect(result).toEqual(favorite);
      expect(prisma.userFavorite.findUniqueOrThrow).toHaveBeenCalledWith(
        expect.objectContaining({
          where: {
            userId_productId: { userId: 'user-1', productId: 'prod-1' },
          },
        }),
      );
    });

    it('throws NotFoundException when removing a missing favorite', async () => {
      const { service, prisma } = createService();
      prisma.userFavorite.deleteMany.mockResolvedValue({ count: 0 });

      await expect(
        service.removeFavorite('user-1', 'prod-missing'),
      ).rejects.toBeInstanceOf(NotFoundException);
    });
  });
});