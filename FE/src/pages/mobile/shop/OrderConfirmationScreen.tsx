import React, { useState } from 'react';
import { ScrollView, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { MobileStackLayout } from '../../../layouts/MobileStackLayout';
import { Button } from '../../../components/common/Button';
import { useCart } from '../../../hooks/useCart';
import { useQueryClient } from '@tanstack/react-query';
import { useNotificationStore } from '../../../store/notificationStore';
import { useAuth } from '../../../hooks/useAuth';
import { orderService } from '../../../services/orderService';
import { COLORS, RADIUS, SPACING } from '../../../styles/variables';
import { TYPOGRAPHY } from '../../../styles/typography';
import { formatCurrency } from '../../../utils/formatCurrency';

// Quy chuan 3.14: Order Confirmation
export const OrderConfirmationScreen: React.FC<{ navigation: any }> = ({ navigation }) => {
  const { items, draftShipping, subtotal, shippingFee, total, clearCart, addOrder } = useCart();
  const { user } = useAuth();
  const queryClient = useQueryClient();
  const showToast = useNotificationStore(s => s.showToast);
  const [submitting, setSubmitting] = useState(false);

  const handleSubmitOrder = async () => {
    if (submitting) return;
    if (!user || !items.length) {
      showToast('Kiểm tra đăng nhập và giỏ hàng trước khi đặt.', 'ERROR');
      return;
    }
    setSubmitting(true);
    try {
      const order = await orderService.createOrder({
        userId: user.id,
        items,
        shippingInformation: draftShipping,
        paymentMethod: 'COD',
      });
      addOrder(order);
      clearCart();
      void queryClient.invalidateQueries({ queryKey: ['products'] });
      navigation.replace('OrderSuccess', { order });
    } catch (err) {
      void queryClient.invalidateQueries({ queryKey: ['products'] });
      showToast(err instanceof Error ? err.message : 'Không thể đặt đơn. Vui lòng thử lại.', 'ERROR');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <MobileStackLayout title="Xác Nhận Đơn Hàng" onBack={() => navigation.goBack()}>
      <ScrollView contentContainerStyle={styles.container}>
        <View style={styles.card}>
          <View style={styles.rowBetween}>
            <Text style={TYPOGRAPHY.h3}>Thông tin nhận hàng</Text>
            <TouchableOpacity onPress={() => navigation.goBack()}>
              <Text style={{ color: COLORS.primaryDark, fontWeight: '600' }}>Thay đổi</Text>
            </TouchableOpacity>
          </View>
          <Text style={[TYPOGRAPHY.body, { marginTop: 6 }]}>
            {draftShipping.recipientName} • {draftShipping.phone}
          </Text>
          <Text style={[TYPOGRAPHY.caption, { marginTop: 4 }]}>{draftShipping.address}</Text>
        </View>

        <View style={styles.card}>
          <Text style={TYPOGRAPHY.h3}>Danh sách sản phẩm ({items.length})</Text>
          {items.map((item) => (
            <View key={`${item.productId}-${item.variantId}`} style={styles.itemRow}>
              <Text style={TYPOGRAPHY.body}>
                {item.productName} (Size {item.variantLabel}) x{item.quantity}
              </Text>
              <Text style={TYPOGRAPHY.h3}>
                {formatCurrency(item.unitPrice * item.quantity)}
              </Text>
            </View>
          ))}
        </View>

        <View style={styles.card}>
          <Text style={TYPOGRAPHY.h3}>Phương thức thanh toán</Text>
          <Text style={TYPOGRAPHY.body}>Thanh toán khi nhận hàng (COD)</Text>
          <Text style={TYPOGRAPHY.caption}>Đơn thử nghiệm. Không giao hàng hoặc thu tiền thật.</Text>
        </View>

        <View style={styles.card}>
          <View style={styles.rowBetween}>
            <Text style={TYPOGRAPHY.body}>Tạm tính</Text>
            <Text style={TYPOGRAPHY.body}>{formatCurrency(subtotal)}</Text>
          </View>
          <View style={[styles.rowBetween, { marginTop: 6 }]}>
            <Text style={TYPOGRAPHY.body}>Phí vận chuyển</Text>
            <Text style={TYPOGRAPHY.body}>
              {shippingFee === 0 ? 'Miễn phí' : formatCurrency(shippingFee)}
            </Text>
          </View>
          <View style={[styles.rowBetween, { marginTop: 10 }]}>
            <Text style={TYPOGRAPHY.h3}>Tổng thanh toán</Text>
            <Text style={[TYPOGRAPHY.h2, { color: COLORS.secondary }]}>
              {formatCurrency(total)}
            </Text>
          </View>
        </View>

        <Button
          title="Xác nhận đặt hàng"
          loading={submitting}
          onPress={handleSubmitOrder}
        />
      </ScrollView>
    </MobileStackLayout>
  );
};

const styles = StyleSheet.create({
  container: { padding: SPACING.md, paddingBottom: SPACING.xl },
  card: {
    backgroundColor: COLORS.surface,
    borderRadius: RADIUS.card,
    padding: SPACING.md,
    borderWidth: 1,
    borderColor: COLORS.border,
    marginBottom: SPACING.md,
  },
  rowBetween: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  itemRow: { marginTop: 8, paddingTop: 8, borderTopWidth: 1, borderTopColor: COLORS.border },
});
