import {
  BadRequestException,
  ConflictException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import {
  OrderStatus,
  Prisma,
  ProductStatus,
  VariantStatus,
} from '@prisma/client';
import { randomBytes } from 'node:crypto';
import { PrismaService } from '../../prisma/prisma.service.js';
import { CreateOrderDto } from './dto/order.dto.js';

const FREE_SHIPPING_THRESHOLD = new Prisma.Decimal(500000);
const DEFAULT_SHIPPING_FEE = new Prisma.Decimal(30000);
const MAX_ORDER_CODE_ATTEMPTS = 3;

const ALLOWED_STATUS_TRANSITIONS: Record<OrderStatus, OrderStatus[]> = {
  [OrderStatus.PENDING]: [
    OrderStatus.CONFIRMED,
    OrderStatus.PROCESSING,
    OrderStatus.CANCELLED,
  ],
  [OrderStatus.CONFIRMED]: [
    OrderStatus.PROCESSING,
    OrderStatus.SHIPPED,
    OrderStatus.CANCELLED,
  ],
  [OrderStatus.PROCESSING]: [OrderStatus.SHIPPED, OrderStatus.CANCELLED],
  [OrderStatus.SHIPPED]: [OrderStatus.DELIVERED],
  [OrderStatus.DELIVERED]: [],
  [OrderStatus.CANCELLED]: [],
};

const orderInclude = {
  items: {
    include: {
      variant: {
        include: {
          product: {
            select: {
              id: true,
              thumbnail: true,
              images: { orderBy: [{ sortOrder: 'asc' }, { id: 'asc' }], take: 1 },
            },
          },
        },
      },
    },
  },
  user: { select: { id: true, fullName: true, email: true } },
} satisfies Prisma.OrderInclude;

export type OrderListQuery = {
  page?: string;
  limit?: string;
  status?: string;
  search?: string;
};

@Injectable()
export class OrdersService {
  constructor(private readonly prisma: PrismaService) {}

  async listForUser(userId: string, query: OrderListQuery = {}) {
    const hasPagination = query.page !== undefined || query.limit !== undefined;
    const page = this.parsePositiveInteger(query.page, 1, 'page');
    const limit = this.parsePositiveInteger(query.limit, 20, 'limit');
    if (limit > 100) {
      throw new BadRequestException('limit cannot exceed 100.');
    }

    const status = this.parseOrderStatus(query.status);

    const orders = await this.prisma.order.findMany({
      where: {
        userId,
        ...(status ? { status } : {}),
      },
      include: orderInclude,
      orderBy: { createdAt: 'desc' },
      ...(hasPagination ? { skip: (page - 1) * limit, take: limit } : {}),
    });
    return orders.map((order) => this.toFrontendOrder(order));
  }

  async findByIdForUser(userId: string, id: string) {
    const order = await this.prisma.order.findFirst({
      where: {
        userId,
        OR: [{ id }, { orderCode: id }],
      },
      include: orderInclude,
    });
    if (!order) {
      throw new NotFoundException('Order not found.');
    }
    return this.toFrontendOrder(order);
  }

  async create(userId: string, dto: CreateOrderDto) {
    if (dto.simulateFailure) {
      throw new BadRequestException({
        code: 'PAYMENT_FAILED',
        message: 'Payment failed (Code: E-PAY-601).',
      });
    }
    if (!dto.items.length) {
      throw new BadRequestException('Order must contain at least one item.');
    }

    // Gộp số lượng nếu client gửi trùng variantId
    const quantityByVariantId = new Map<string, number>();
    for (const item of dto.items) {
      const variantId = item.variantId.trim();
      quantityByVariantId.set(
        variantId,
        (quantityByVariantId.get(variantId) ?? 0) + item.quantity,
      );
    }
    const variantIds = [...quantityByVariantId.keys()];

    for (let attempt = 1; attempt <= MAX_ORDER_CODE_ATTEMPTS; attempt++) {
      const orderCode = this.generateOrderCode();
      try {
        const order = await this.prisma.$transaction(async (tx) => {
          const variants = await tx.productVariant.findMany({
            where: { id: { in: variantIds } },
            include: {
              product: { select: { id: true, name: true, status: true } },
            },
          });
          const variantMap = new Map(variants.map((v) => [v.id, v]));

          let subtotal = new Prisma.Decimal(0);
          const orderItemsData: Array<{
            variantId: string;
            productName: string;
            sku: string;
            unitPrice: Prisma.Decimal;
            quantity: number;
            subtotal: Prisma.Decimal;
          }> = [];

          for (const [variantId, quantity] of quantityByVariantId) {
            const variant = variantMap.get(variantId);
            if (!variant) {
              throw new NotFoundException(
                `Product variant ${variantId} not found.`,
              );
            }
            if (
              variant.status !== VariantStatus.ACTIVE ||
              variant.product.status !== ProductStatus.AVAILABLE
            ) {
              throw new ConflictException({
                code:
                  variant.product.status === ProductStatus.OUT_OF_STOCK
                    ? 'OUT_OF_STOCK'
                    : 'PRODUCT_UNAVAILABLE',
                message: `Product "${variant.product.name}" (${variant.sku}) is currently unavailable.`,
              });
            }

            // Trừ tồn kho nguyên tử có điều kiện để chống âm kho khi đặt đồng thời
            const decremented = await tx.productVariant.updateMany({
              where: {
                id: variant.id,
                status: VariantStatus.ACTIVE,
                stock: { gte: quantity },
              },
              data: { stock: { decrement: quantity } },
            });
            if (decremented.count !== 1) {
              throw new ConflictException({
                code: 'OUT_OF_STOCK',
                message: `Insufficient stock for "${variant.product.name}" (${variant.sku}).`,
              });
            }

            const unitPrice = variant.price;
            const lineSubtotal = unitPrice.mul(quantity);
            subtotal = subtotal.add(lineSubtotal);

            orderItemsData.push({
              variantId: variant.id,
              productName: variant.product.name,
              sku: variant.sku,
              unitPrice,
              quantity,
              subtotal: lineSubtotal,
            });
          }

          const shippingFee = subtotal.gte(FREE_SHIPPING_THRESHOLD)
            ? new Prisma.Decimal(0)
            : DEFAULT_SHIPPING_FEE;
          const totalAmount = subtotal.add(shippingFee);

          return tx.order.create({
            data: {
              orderCode,
              userId,
              recipientName: dto.shippingInformation.recipientName.trim(),
              phone: dto.shippingInformation.phone.trim(),
              shippingAddress: dto.shippingInformation.address.trim(),
              note: dto.shippingInformation.note?.trim() || null,
              totalAmount,
              status: OrderStatus.PENDING,
              items: { create: orderItemsData },
            },
            include: orderInclude,
          });
        });

        return this.toFrontendOrder(order, dto.paymentMethod ?? 'COD');
      } catch (error) {
        if (
          this.isOrderCodeConflict(error) &&
          attempt < MAX_ORDER_CODE_ATTEMPTS
        ) {
          continue;
        }
        throw error;
      }
    }

    throw new ConflictException('Could not generate a unique order code.');
  }

  async cancel(userId: string, id: string) {
    return this.prisma.$transaction(async (tx) => {
      const order = await tx.order.findFirst({
        where: { userId, OR: [{ id }, { orderCode: id }] },
        include: { items: true },
      });
      if (!order) {
        throw new NotFoundException('Order not found.');
      }

      const updated = await tx.order.updateMany({
        where: {
          id: order.id,
          status: { in: [OrderStatus.PENDING, OrderStatus.CONFIRMED] },
        },
        data: { status: OrderStatus.CANCELLED },
      });
      if (updated.count !== 1) {
        throw new ConflictException({
          code: 'ORDER_NOT_CANCELLABLE',
          message: 'Only PENDING or CONFIRMED orders can be cancelled.',
        });
      }

      for (const item of order.items) {
        await tx.productVariant.update({
          where: { id: item.variantId },
          data: { stock: { increment: item.quantity } },
        });
      }

      return {
        cancelled: true,
        orderId: order.id,
        orderCode: order.orderCode,
        status: OrderStatus.CANCELLED,
      };
    });
  }

  listAdmin(query: OrderListQuery = {}) {
    const hasPagination = query.page !== undefined || query.limit !== undefined;
    const page = this.parsePositiveInteger(query.page, 1, 'page');
    const limit = this.parsePositiveInteger(query.limit, 20, 'limit');
    if (limit > 100) {
      throw new BadRequestException('limit cannot exceed 100.');
    }

    const status = this.parseOrderStatus(query.status);
    const search = query.search?.trim();

    return this.prisma.order.findMany({
      where: {
        ...(status ? { status } : {}),
        ...(search
          ? {
              OR: [
                { orderCode: { contains: search, mode: 'insensitive' } },
                { recipientName: { contains: search, mode: 'insensitive' } },
                { phone: { contains: search, mode: 'insensitive' } },
              ],
            }
          : {}),
      },
      include: orderInclude,
      orderBy: { createdAt: 'desc' },
      ...(hasPagination ? { skip: (page - 1) * limit, take: limit } : {}),
    });
  }

  async findByIdAdmin(id: string) {
    const order = await this.prisma.order.findFirst({
      where: { OR: [{ id }, { orderCode: id }] },
      include: orderInclude,
    });
    if (!order) {
      throw new NotFoundException('Order not found.');
    }
    return order;
  }

  async updateStatus(id: string, status: OrderStatus) {
    return this.prisma.$transaction(async (tx) => {
      const existing = await tx.order.findFirst({
        where: { OR: [{ id }, { orderCode: id }] },
        include: { items: true },
      });
      if (!existing) {
        throw new NotFoundException('Order not found.');
      }

      if (existing.status === status) {
        return tx.order.findUniqueOrThrow({
          where: { id: existing.id },
          include: orderInclude,
        });
      }

      const allowedNext = ALLOWED_STATUS_TRANSITIONS[existing.status];
      if (!allowedNext.includes(status)) {
        throw new ConflictException({
          code: 'INVALID_ORDER_STATUS_TRANSITION',
          message: `Cannot transition order status from ${existing.status} to ${status}.`,
        });
      }

      const updated = await tx.order.updateMany({
        where: { id: existing.id, status: existing.status },
        data: { status },
      });
      if (updated.count !== 1) {
        throw new ConflictException({
          code: 'ORDER_STATUS_CONFLICT',
          message: 'Order status was changed concurrently. Please retry.',
        });
      }

      if (status === OrderStatus.CANCELLED) {
        for (const item of existing.items) {
          await tx.productVariant.update({
            where: { id: item.variantId },
            data: { stock: { increment: item.quantity } },
          });
        }
      }

      return tx.order.findUniqueOrThrow({
        where: { id: existing.id },
        include: orderInclude,
      });
    });
  }

  private generateOrderCode(): string {
    const year = new Date().getFullYear();
    const suffix = randomBytes(3).toString('hex').toUpperCase();
    return `HAGL-${year}-${suffix}`;
  }

  private isOrderCodeConflict(error: unknown): boolean {
    if (
      !(error instanceof Prisma.PrismaClientKnownRequestError) ||
      error.code !== 'P2002'
    ) {
      return false;
    }
    const target = error.meta?.target;
    if (Array.isArray(target)) {
      return target.includes('orderCode');
    }
    return typeof target === 'string' && target.includes('orderCode');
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

  private parseOrderStatus(
    value: string | undefined,
  ): OrderStatus | undefined {
    if (value === undefined) {
      return undefined;
    }
    const matched = Object.values(OrderStatus).find(
      (candidate) => candidate === value,
    );
    if (!matched) {
      throw new BadRequestException('status is invalid.');
    }
    return matched;
  }

  private toFrontendOrder(
    order: Prisma.OrderGetPayload<{ include: typeof orderInclude }>,
    paymentMethod: 'COD' | 'BANK_TRANSFER' = 'COD',
  ) {
    const subtotal = order.items.reduce(
      (sum, item) => sum + Number(item.subtotal),
      0,
    );
    const total = Number(order.totalAmount);
    const shippingFee = Math.max(0, total - subtotal);
    const mappedStatus =
      order.status === OrderStatus.SHIPPED
        ? 'SHIPPING'
        : order.status === OrderStatus.CONFIRMED
          ? 'PROCESSING'
          : order.status;

    return {
      id: order.orderCode,
      orderId: order.id,
      userId: order.userId,
      items: order.items.map((item) => ({
        productId: item.variant.product.id,
        variantId: item.variantId,
        productName: item.productName,
        variantLabel: item.variant.size ?? item.variant.color ?? item.sku,
        image:
          item.variant.product.thumbnail ??
          item.variant.product.images[0]?.imageUrl ??
          '',
        quantity: item.quantity,
        unitPrice: Number(item.unitPrice),
        maxStock: item.variant.stock,
      })),
      shippingInformation: {
        recipientName: order.recipientName,
        phone: order.phone,
        address: order.shippingAddress,
        note: order.note ?? undefined,
      },
      subtotal,
      shippingFee,
      discount: 0,
      total,
      paymentMethod,
      paymentStatus: paymentMethod === 'COD' ? 'UNPAID' : 'PAID',
      orderStatus: mappedStatus,
      createdAt: order.createdAt.toISOString(),
    };
  }
}