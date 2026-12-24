import React, { useState } from 'react';
import { ScrollView, StyleSheet, Text, View } from 'react-native';
import { MobileStackLayout } from '../../../layouts/MobileStackLayout';
import { EmptyState } from '../../../components/common/EmptyState';
import { Button } from '../../../components/common/Button';
import { Modal } from '../../../components/common/Modal';
import { useQueryClient } from '@tanstack/react-query';
import { useCart } from '../../../hooks/useCart';
import { orderService } from '../../../services/orderService';
import { useNotificationStore } from '../../../store/notificationStore';
import { COLORS, RADIUS, SPACING } from '../../../styles/variables';
import { TYPOGRAPHY } from '../../../styles/typography';
import { formatCurrency } from '../../../utils/formatCurrency';
import { formatDateTime } from '../../../utils/formatDate';

// Quy chuan 3.16: Order Detail
export const OrderDetailScreen: React.FC<{ route: any; navigation: any }> = ({
  route,
  navigation,
}) => {
  const { orderId } = route.params;
  const { orders, markOrderCancelled } = useCart();
  const { showToast } = useNotificationStore();
  const [confirmCancel, setConfirmCancel] = useState(false);

  const [busy, setBusy] = useState(false);
  const queryClient = useQueryClient();
  const order = orders.find((o) => o.id === orderId);

  if (!order) {
    return (
      <MobileStackLayout title="Chi Tiết Đơn Hàng" onBack={() => navigation.goBack()}>
        <EmptyState title="Không tìm thấy đơn hàng" description="Mã đơn hàng không tồn tại." />
      </MobileStackLayout>
    );
  }

  const canCancel = order.canCancel ?? (order.orderStatus === 'PENDING');

  const handleCancelOrder = async () => {
    if (busy) return;
    setBusy(true);
    setConfirmCancel(false);
    try {
      await orderService.cancelOrder(order.id);
      markOrderCancelled(order.id);
      void queryClient.invalidateQueries({ queryKey: ['products'] });
      showToast('Đã hủy đơn hàng');
    } catch {
      showToast('Không thể hủy. Về Tài khoản để xem trạng thái mới nhất.', 'ERROR');
    } finally {
      setBusy(false);
    }
  };

  return (
    <MobileStackLayout title="Chi Tiết Đơn Hàng" onBack={() => navigation.goBack()}>
      <ScrollView contentContainerStyle={styles.container}>
        <View style={styles.card}>
          <Text style={TYPOGRAPHY.h3}>Mã đơn: #{order.id}</Text>
          <Text style={[TYPOGRAPHY.caption, { marginTop: 4 }]}>
            Ngày đặt: {formatDateTime(order.createdAt)}
          </Text>
          <Text style={[TYPOGRAPHY.body, { color: COLORS.primaryDark, marginTop: 6, fontWeight: '700' }]}>
            Trạng thái: {order.orderStatus}
          </Text>
        </View>

        <View style={styles.card}>
          <Text style={TYPOGRAPHY.h3}>Thông tin giao hàng</Text>
          <Text style={[TYPOGRAPHY.body, { marginTop: 6 }]}>
            {order.shippingInformation.recipientName} • {order.shippingInformation.phone}
          </Text>
          <Text style={[TYPOGRAPHY.caption, { marginTop: 4 }]}>
            {order.shippingInformation.address}
          </Text>
        </View>

        <View style={styles.card}>
          <Text style={TYPOGRAPHY.h3}>Sản phẩm đã đặt</Text>
          {order.items.map((item) => (
            <Text key={`${item.productId}-${item.variantId}`} style={[TYPOGRAPHY.body, { marginTop: 6 }]}>
              • {item.productName} (Size {item.variantLabel}) x{item.quantity} —{' '}
              {formatCurrency(item.unitPrice * item.quantity)}
            </Text>
          ))}
          <Text style={[TYPOGRAPHY.h2, { color: COLORS.secondary, marginTop: 12 }]}>
            Tổng tiền: {formatCurrency(order.total)}
          </Text>
        </View>

        {canCancel ? (
          <Button title="Hủy đơn" loading={busy} variant="danger" onPress={() => setConfirmCancel(true)} />
        ) : null}
      </ScrollView>

      <Modal
        visible={confirmCancel}
        title="Xác nhận hủy đơn hàng"
        description={`Bạn có chắc chắn muốn hủy đơn hàng #${order.id}?`}
        confirmLabel="Xác nhận hủy"
        danger
        onCancel={() => setConfirmCancel(false)}
        onConfirm={handleCancelOrder}
      />
    </MobileStackLayout>
  );
};

const styles = StyleSheet.create({
  container: { padding: SPACING.md },
  card: {
    backgroundColor: COLORS.surface,
    borderRadius: RADIUS.card,
    padding: SPACING.md,
    borderWidth: 1,
    borderColor: COLORS.border,
    marginBottom: SPACING.md,
  },
});
