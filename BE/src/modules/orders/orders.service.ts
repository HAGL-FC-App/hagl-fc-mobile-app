import {
  BadRequestException,
  ConflictException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { OrderStatus, Prisma } from '@prisma/client';
import { PrismaService } from '../../prisma/prisma.service.js';
import { CreateOrderDto } from './dto/order.dto.js';

const orderInclude = {
  items: {
    include: {
      variant: {
        include: {
          product: {
            select: {
              id: true,
              thumbnail: true,
              images: { orderBy: { sortOrder: 'asc' }, take: 1 },
            },
          },
        },
      },
    },
  },
  user: { select: { id: true, fullName: true, email: true } },
} satisfies Prisma.OrderInclude;

@Injectable()
export class OrdersService {
  constructor(private readonly prisma: PrismaService) {}

  async listForUser(userId: string) {
    const orders = await this.prisma.order.findMany({
      where: { userId },
      include: orderInclude,
      orderBy: { createdAt: 'desc' },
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
    if (dto.paymentMethod && dto.paymentMethod !== 'COD') {
      throw new BadRequestException('Bản thử nghiệm chỉ hỗ trợ đơn COD.');
    }
    if (!dto.shippingInformation) {
      throw new BadRequestException('Thiếu thông tin giao hàng.');
    }
    if (dto.simulateFailure) {
      throw new BadRequestException(
        'Giao dịch thanh toán không thành công (Mã: E-PAY-601)',
      );
    }
    if (!dto.items.length) {
      throw new BadRequestException('Order must contain at least one item.');
    }

    const order = await this.prisma.$transaction(async (tx) => {
      const variantIds = [...new Set(dto.items.map((item) => item.variantId))];
      const variants = await tx.productVariant.findMany({
        where: { id: { in: variantIds } },
        include: { product: { select: { id: true, name: true } } },
      });
      const variantMap = new Map(variants.map((v) => [v.id, v]));

      let subtotal = 0;
      const orderItemsData: Array<{
        variantId: string;
        productName: string;
        sku: string;
        unitPrice: number;
        quantity: number;
        subtotal: number;
      }> = [];

      for (const item of dto.items) {
        const variant = variantMap.get(item.variantId);
        if (!variant) {
          throw new NotFoundException(
            `Product variant ${item.variantId} not found.`,
          );
        }
        const reserved = await tx.productVariant.updateMany({
          where: {
            id: variant.id, status: 'ACTIVE', product: { status: 'AVAILABLE' },
            stock: { gte: item.quantity },
          },
          data: { stock: { decrement: item.quantity } },
        });
        if (reserved.count !== 1) {
          throw new ConflictException(
            `Sản phẩm "${variant.product.name}" không đủ tồn kho.`,
          );
        }
        const unitPrice = Number(variant.price);
        const lineSubtotal = unitPrice * item.quantity;
        subtotal += lineSubtotal;

        orderItemsData.push({
          variantId: variant.id,
          productName: variant.product.name,
          sku: variant.sku,
          unitPrice,
          quantity: item.quantity,
          subtotal: lineSubtotal,
        });
      }

      const shippingFee = subtotal >= 500000 ? 0 : 30000;
      const totalAmount = subtotal + shippingFee;
      const orderCode = `HAGL-${new Date().getFullYear()}-${Math.floor(1000 + Math.random() * 9000)}`;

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
  }

  async cancel(userId: string, id: string) {
    const order = await this.prisma.order.findFirst({
      where: { userId, OR: [{ id }, { orderCode: id }] },
      include: { items: true },
    });
    if (!order) {
      throw new NotFoundException('Order not found.');
    }
    if (
      order.status !== OrderStatus.PENDING &&
      order.status !== OrderStatus.CONFIRMED
    ) {
      throw new ConflictException(
        'Chỉ có thể hủy đơn hàng ở trạng thái Chờ xác nhận.',
      );
    }

    await this.prisma.$transaction(async (tx) => {
      const cancelled = await tx.order.updateMany({
        where: { id: order.id, status: { in: ['PENDING', 'CONFIRMED'] } },
        data: { status: OrderStatus.CANCELLED },
      });
      if (cancelled.count !== 1) {
        throw new ConflictException('Trạng thái đơn vừa thay đổi. Vui lòng tải lại.');
      }
      for (const item of order.items) {
        await tx.productVariant.update({
          where: { id: item.variantId },
          data: { stock: { increment: item.quantity } },
        });
      }
    });

    return { cancelled: true };
  }

  listAdmin() {
    return this.prisma.order.findMany({
      include: orderInclude,
      orderBy: { createdAt: 'desc' },
    });
  }

  async updateStatus(id: string, status: OrderStatus) {
    const existing = await this.prisma.order.findUnique({ where: { id } });
    if (!existing) {
      throw new NotFoundException('Order not found.');
    }
    return this.prisma.order.update({
      where: { id },
      data: { status },
      include: orderInclude,
    });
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
      canCancel: order.status === 'PENDING' || order.status === 'CONFIRMED',
      createdAt: order.createdAt.toISOString(),
    };
  }
}
