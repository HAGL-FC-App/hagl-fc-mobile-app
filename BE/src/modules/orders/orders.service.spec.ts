import {
  BadRequestException,
  ConflictException,
  NotFoundException,
} from '@nestjs/common';
import {
  OrderStatus,
  Prisma,
  ProductStatus,
  VariantStatus,
} from '@prisma/client';
import type { PrismaService } from '../../prisma/prisma.service.js';
import { OrdersService } from './orders.service.js';

const CREATED_AT = new Date('2026-12-23T12:00:00.000Z');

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

function makeOrder(overrides: Record<string, unknown> = {}) {
  return {
    id: 'order-1',
    orderCode: 'HAGL-2026-ABCDEF',
    userId: 'user-1',
    recipientName: 'Nguyen Van A',
    phone: '0901234567',
    shippingAddress: '01 Quang Trung, Pleiku',
    note: null,
    totalAmount: new Prisma.Decimal(650000),
    status: OrderStatus.PENDING,
    createdAt: CREATED_AT,
    updatedAt: CREATED_AT,
    user: { id: 'user-1', fullName: 'Nguyen Van A', email: 'a@haglfc.vn' },
    items: [
      {
        id: 'oi-1',
        orderId: 'order-1',
        variantId: 'var-1',
        productName: 'Áo đấu HAGL',
        sku: 'HAGL-HOME-24-M',
        unitPrice: new Prisma.Decimal(650000),
        quantity: 1,
        subtotal: new Prisma.Decimal(650000),
        variant: {
          id: 'var-1',
          sku: 'HAGL-HOME-24-M',
          size: 'M',
          color: null,
          stock: 9,
          product: {
            id: 'prod-1',
            thumbnail: 'https://cdn.example.com/shirt.png',
            images: [],
          },
        },
      },
    ],
    ...overrides,
  };
}

function makeShippingInfo() {
  return {
    recipientName: 'Nguyen Van A',
    phone: '0901234567',
    address: '01 Quang Trung, Pleiku',
  };
}

function createPrismaMock() {
  const tx = {
    productVariant: {
      findMany: vi.fn(),
      updateMany: vi.fn(),
      update: vi.fn(),
    },
    order: {
      create: vi.fn(),
      findFirst: vi.fn(),
      updateMany: vi.fn(),
      findUniqueOrThrow: vi.fn(),
    },
  };
  const prisma = {
    $transaction: vi.fn(async (fn: (client: typeof tx) => unknown) => fn(tx)),
    order: {
      findMany: vi.fn(),
      findFirst: vi.fn(),
    },
  };

  return { prisma, tx };
}

function createService() {
  const { prisma, tx } = createPrismaMock();
  const service = new OrdersService(prisma as unknown as PrismaService);
  return { service, prisma, tx };
}

async function expectHttpErrorCode<T extends BadRequestException | ConflictException>(
  promise: Promise<unknown>,
  ErrorClass: new (...args: never[]) => T,
  expectedCode: string,
) {
  try {
    await promise;
    expect.unreachable(`Expected ${ErrorClass.name} (${expectedCode})`);
  } catch (error) {
    expect(error).toBeInstanceOf(ErrorClass);
    expect((error as T).getResponse()).toMatchObject({ code: expectedCode });
  }
}

describe('OrdersService', () => {
  describe('create (2.13)', () => {
    it('rejects simulateFailure with PAYMENT_FAILED code', async () => {
      const { service, prisma } = createService();

      await expectHttpErrorCode(
        service.create('user-1', {
          items: [{ variantId: 'var-1', quantity: 1 }],
          shippingInformation: makeShippingInfo(),
          simulateFailure: true,
        }),
        BadRequestException,
        'PAYMENT_FAILED',
      );
      expect(prisma.$transaction).not.toHaveBeenCalled();
    });

    it('merges duplicate variantId lines, ignores client price, and adds 30000 shipping fee below 500000', async () => {
      const { service, tx } = createService();
      tx.productVariant.findMany.mockResolvedValue([
        {
          id: 'var-scarf',
          sku: 'HAGL-SCARF-FREE',
          price: new Prisma.Decimal(180000),
          stock: 10,
          status: VariantStatus.ACTIVE,
          product: {
            id: 'prod-scarf',
            name: 'Khăn len',
            status: ProductStatus.AVAILABLE,
          },
        },
      ]);
      tx.productVariant.updateMany.mockResolvedValue({ count: 1 });
      tx.order.create.mockImplementation(
        async (args: { data: { orderCode: string; totalAmount: Prisma.Decimal } }) =>
          makeOrder({
            orderCode: args.data.orderCode,
            totalAmount: args.data.totalAmount,
            items: [
              {
                ...makeOrder().items[0],
                variantId: 'var-scarf',
                productName: 'Khăn len',
                sku: 'HAGL-SCARF-FREE',
                unitPrice: new Prisma.Decimal(180000),
                quantity: 2,
                subtotal: new Prisma.Decimal(360000),
              },
            ],
          }),
      );

      const result = await service.create('user-1', {
        userId: 'spoofed-user',
        items: [
          { variantId: 'var-scarf', quantity: 1, unitPrice: 1 },
          { variantId: ' var-scarf ', quantity: 1, unitPrice: 1 },
        ],
        shippingInformation: makeShippingInfo(),
        paymentMethod: 'BANK_TRANSFER',
      });

      expect(tx.productVariant.updateMany).toHaveBeenCalledWith({
        where: {
          id: 'var-scarf',
          status: VariantStatus.ACTIVE,
          stock: { gte: 2 },
        },
        data: { stock: { decrement: 2 } },
      });
      expect(tx.order.create).toHaveBeenCalledWith(
        expect.objectContaining({
          data: expect.objectContaining({
            userId: 'user-1',
            totalAmount: new Prisma.Decimal(390000),
          }),
        }),
      );
      expect(result.subtotal).toBe(360000);
      expect(result.shippingFee).toBe(30000);
      expect(result.total).toBe(390000);
      expect(result.paymentStatus).toBe('PAID');
    });

    it('waives shipping fee when subtotal meets 500000 threshold', async () => {
      const { service, tx } = createService();
      tx.productVariant.findMany.mockResolvedValue([
        {
          id: 'var-1',
          sku: 'HAGL-HOME-24-M',
          price: new Prisma.Decimal(650000),
          stock: 5,
          status: VariantStatus.ACTIVE,
          product: {
            id: 'prod-1',
            name: 'Áo đấu HAGL',
            status: ProductStatus.AVAILABLE,
          },
        },
      ]);
      tx.productVariant.updateMany.mockResolvedValue({ count: 1 });
      tx.order.create.mockResolvedValue(makeOrder());

      const result = await service.create('user-1', {
        items: [{ variantId: 'var-1', quantity: 1 }],
        shippingInformation: makeShippingInfo(),
      });

      expect(tx.order.create).toHaveBeenCalledWith(
        expect.objectContaining({
          data: expect.objectContaining({
            totalAmount: new Prisma.Decimal(650000),
          }),
        }),
      );
      expect(result.shippingFee).toBe(0);
      expect(result.total).toBe(650000);
    });

    it('throws OUT_OF_STOCK when atomic stock decrement matches 0 rows', async () => {
      const { service, tx } = createService();
      tx.productVariant.findMany.mockResolvedValue([
        {
          id: 'var-1',
          sku: 'HAGL-HOME-24-M',
          price: new Prisma.Decimal(650000),
          stock: 1,
          status: VariantStatus.ACTIVE,
          product: {
            id: 'prod-1',
            name: 'Áo đấu HAGL',
            status: ProductStatus.AVAILABLE,
          },
        },
      ]);
      tx.productVariant.updateMany.mockResolvedValue({ count: 0 });

      await expectHttpErrorCode(
        service.create('user-1', {
          items: [{ variantId: 'var-1', quantity: 2 }],
          shippingInformation: makeShippingInfo(),
        }),
        ConflictException,
        'OUT_OF_STOCK',
      );
      expect(tx.order.create).not.toHaveBeenCalled();
    });

    it('rejects INACTIVE variants with PRODUCT_UNAVAILABLE', async () => {
      const { service, tx } = createService();
      tx.productVariant.findMany.mockResolvedValue([
        {
          id: 'var-1',
          sku: 'HAGL-OLD',
          price: new Prisma.Decimal(650000),
          stock: 5,
          status: VariantStatus.INACTIVE,
          product: {
            id: 'prod-1',
            name: 'Áo cũ',
            status: ProductStatus.AVAILABLE,
          },
        },
      ]);

      await expectHttpErrorCode(
        service.create('user-1', {
          items: [{ variantId: 'var-1', quantity: 1 }],
          shippingInformation: makeShippingInfo(),
        }),
        ConflictException,
        'PRODUCT_UNAVAILABLE',
      );
    });

    it('retries once when orderCode hits P2002 unique conflict', async () => {
      const { service, prisma, tx } = createService();
      tx.productVariant.findMany.mockResolvedValue([
        {
          id: 'var-1',
          sku: 'HAGL-HOME-24-M',
          price: new Prisma.Decimal(650000),
          stock: 5,
          status: VariantStatus.ACTIVE,
          product: {
            id: 'prod-1',
            name: 'Áo đấu HAGL',
            status: ProductStatus.AVAILABLE,
          },
        },
      ]);
      tx.productVariant.updateMany.mockResolvedValue({ count: 1 });
      tx.order.create
        .mockRejectedValueOnce(
          createPrismaError('P2002', { target: ['orderCode'] }),
        )
        .mockResolvedValueOnce(makeOrder());

      const result = await service.create('user-1', {
        items: [{ variantId: 'var-1', quantity: 1 }],
        shippingInformation: makeShippingInfo(),
      });

      expect(result.id).toBe('HAGL-2026-ABCDEF');
      expect(prisma.$transaction).toHaveBeenCalledTimes(2);
    });
  });

  describe('cancel (2.13)', () => {
    it('cancels a PENDING order atomically and restores variant stock', async () => {
      const { service, tx } = createService();
      tx.order.findFirst.mockResolvedValue({
        id: 'order-1',
        orderCode: 'HAGL-2026-ABCDEF',
        items: [{ variantId: 'var-1', quantity: 2 }],
      });
      tx.order.updateMany.mockResolvedValue({ count: 1 });

      const result = await service.cancel('user-1', 'HAGL-2026-ABCDEF');

      expect(result).toEqual({
        cancelled: true,
        orderId: 'order-1',
        orderCode: 'HAGL-2026-ABCDEF',
        status: OrderStatus.CANCELLED,
      });
      expect(tx.order.updateMany).toHaveBeenCalledWith({
        where: {
          id: 'order-1',
          status: { in: [OrderStatus.PENDING, OrderStatus.CONFIRMED] },
        },
        data: { status: OrderStatus.CANCELLED },
      });
      expect(tx.productVariant.update).toHaveBeenCalledWith({
        where: { id: 'var-1' },
        data: { stock: { increment: 2 } },
      });
    });

    it('does not restock when concurrent cancellation fails conditional update', async () => {
      const { service, tx } = createService();
      tx.order.findFirst.mockResolvedValue({
        id: 'order-1',
        orderCode: 'HAGL-2026-ABCDEF',
        items: [{ variantId: 'var-1', quantity: 2 }],
      });
      tx.order.updateMany.mockResolvedValue({ count: 0 });

      await expectHttpErrorCode(
        service.cancel('user-1', 'order-1'),
        ConflictException,
        'ORDER_NOT_CANCELLABLE',
      );
      expect(tx.productVariant.update).not.toHaveBeenCalled();
    });

    it('throws NotFoundException when order does not belong to user', async () => {
      const { service, tx } = createService();
      tx.order.findFirst.mockResolvedValue(null);

      await expect(service.cancel('user-1', 'missing')).rejects.toBeInstanceOf(
        NotFoundException,
      );
    });
  });

  describe('listing & admin status transitions (2.13)', () => {
    it('maps CONFIRMED and SHIPPED statuses in listForUser', async () => {
      const { service, prisma } = createService();
      prisma.order.findMany.mockResolvedValue([
        makeOrder({ id: 'o1', status: OrderStatus.CONFIRMED }),
        makeOrder({ id: 'o2', status: OrderStatus.SHIPPED }),
      ]);

      const orders = await service.listForUser('user-1', {
        page: '1',
        limit: '10',
      });

      expect(orders.map((o) => o.orderStatus)).toEqual([
        'PROCESSING',
        'SHIPPING',
      ]);
      expect(prisma.order.findMany).toHaveBeenCalledWith(
        expect.objectContaining({
          where: { userId: 'user-1' },
          skip: 0,
          take: 10,
        }),
      );
    });

    it('rejects invalid status query in listAdmin', () => {
      const { service } = createService();

      expect(() => service.listAdmin({ status: 'UNKNOWN' })).toThrow(
        BadRequestException,
      );
    });

    it('blocks invalid transition from DELIVERED to PENDING', async () => {
      const { service, tx } = createService();
      tx.order.findFirst.mockResolvedValue({
        id: 'order-1',
        status: OrderStatus.DELIVERED,
        items: [],
      });

      await expectHttpErrorCode(
        service.updateStatus('order-1', OrderStatus.PENDING),
        ConflictException,
        'INVALID_ORDER_STATUS_TRANSITION',
      );
      expect(tx.order.updateMany).not.toHaveBeenCalled();
    });

    it('restores stock when admin transitions an order to CANCELLED', async () => {
      const { service, tx } = createService();
      const cancelledOrder = makeOrder({ status: OrderStatus.CANCELLED });
      tx.order.findFirst.mockResolvedValue({
        id: 'order-1',
        status: OrderStatus.PROCESSING,
        items: [{ variantId: 'var-1', quantity: 3 }],
      });
      tx.order.updateMany.mockResolvedValue({ count: 1 });
      tx.order.findUniqueOrThrow.mockResolvedValue(cancelledOrder);

      const result = await service.updateStatus('order-1', OrderStatus.CANCELLED);

      expect(result.status).toBe(OrderStatus.CANCELLED);
      expect(tx.productVariant.update).toHaveBeenCalledWith({
        where: { id: 'var-1' },
        data: { stock: { increment: 3 } },
      });
    });

    it('throws ORDER_STATUS_CONFLICT without restocking on concurrent status update', async () => {
      const { service, tx } = createService();
      tx.order.findFirst.mockResolvedValue({
        id: 'order-1',
        status: OrderStatus.PENDING,
        items: [{ variantId: 'var-1', quantity: 1 }],
      });
      tx.order.updateMany.mockResolvedValue({ count: 0 });

      await expectHttpErrorCode(
        service.updateStatus('order-1', OrderStatus.CANCELLED),
        ConflictException,
        'ORDER_STATUS_CONFLICT',
      );
      expect(tx.productVariant.update).not.toHaveBeenCalled();
    });
  });
});