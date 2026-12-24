import { CartItem, Order, ShippingInformation } from '../types/models';
import { API_CONFIG, apiRequest } from './apiClient';

const delay = (ms: number) => new Promise((r) => setTimeout(r, ms));

export const orderService = {
  listOrders: () => apiRequest<Order[]>('/orders'),

  async createOrder(params: {
    userId: string;
    items: CartItem[];
    shippingInformation: ShippingInformation;
    paymentMethod: 'COD' | 'BANK_TRANSFER';
    simulateFailure?: boolean;
  }): Promise<Order> {
    if (!API_CONFIG.useMock) {
      return apiRequest<Order>('/orders', {
        method: 'POST',
        body: JSON.stringify(params),
      });
    }

    await delay(800);
    if (params.simulateFailure) {
      throw new Error('Giao dịch thanh toán không thành công (Mã: E-PAY-601)');
    }

    const subtotal = params.items.reduce(
      (sum, item) => sum + item.unitPrice * item.quantity,
      0
    );
    const shippingFee = subtotal >= 500000 ? 0 : 30000;

    return {
      id: `HAGL-${new Date().getFullYear()}-${Math.floor(1000 + Math.random() * 9000)}`,
      userId: params.userId,
      items: params.items,
      shippingInformation: params.shippingInformation,
      subtotal,
      shippingFee,
      discount: 0,
      total: subtotal + shippingFee,
      paymentMethod: params.paymentMethod,
      paymentStatus: params.paymentMethod === 'COD' ? 'UNPAID' : 'PAID',
      orderStatus: 'PENDING',
      createdAt: new Date().toISOString(),
    };
  },

  async cancelOrder(orderId: string): Promise<void> {
    if (!API_CONFIG.useMock) {
      await apiRequest(`/orders/${orderId}/cancel`, { method: 'POST' });
      return;
    }
    await delay(400);
  },
};
