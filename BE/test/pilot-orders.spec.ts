import { BadRequestException, ConflictException } from '@nestjs/common';
import { PrismaService } from '../src/prisma/prisma.service.js';
import { OrdersService } from '../src/modules/orders/orders.service.js';
import type { CreateOrderDto } from '../src/modules/orders/dto/order.dto.js';

function fixture() {
  const tx = {
    productVariant: {
      findMany: vi.fn().mockResolvedValue([
        { id: 'v', stock: 1, product: { id: 'p', name: 'Test shirt' } },
      ]),
      updateMany: vi.fn().mockResolvedValue({ count: 0 }),
      update: vi.fn(),
    },
    order: { updateMany: vi.fn().mockResolvedValue({ count: 0 }), create: vi.fn() },
  };
  const prisma = {
    order: {
      findFirst: vi.fn().mockResolvedValue({
        id: 'order', status: 'PENDING', items: [{ variantId: 'v', quantity: 1 }],
      }),
    },
    $transaction: (fn: (context: typeof tx) => unknown) => fn(tx),
  };
  const service = new OrdersService(prisma as unknown as PrismaService);
  return { service, tx };
}

const input: CreateOrderDto = {
  items: [{ variantId: 'v', quantity: 1 }],
  shippingInformation: { recipientName: 'Demo', phone: '0900000000', address: 'Test address' },
  paymentMethod: 'COD',
};

describe('Pilot checkout', () => {
  it('rejects unverified transfers before creating a paid order', async () => {
    const { service, tx } = fixture();
    await expect(service.create('user', { ...input, paymentMethod: 'BANK_TRANSFER' }))
      .rejects.toThrow(BadRequestException);
    expect(tx.productVariant.updateMany).not.toHaveBeenCalled();
  });

  it('rejects a lost reservation even if the variant was in stock when read', async () => {
    const { service, tx } = fixture();
    await expect(service.create('user', input)).rejects.toThrow(ConflictException);
    expect(tx.productVariant.updateMany).toHaveBeenCalledWith({
      where: { id: 'v', stock: { gte: 1 }, status: 'ACTIVE', product: { status: 'AVAILABLE' } },
      data: { stock: { decrement: 1 } },
    });
    expect(tx.order.create).not.toHaveBeenCalled();
  });

  it('does not restock when a concurrent cancellation already changed the order', async () => {
    const { service, tx } = fixture();
    await expect(service.cancel('user', 'order')).rejects.toThrow(ConflictException);
    expect(tx.productVariant.update).not.toHaveBeenCalled();
  });
});
