import React, { useState } from 'react';
import { ScrollView, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { MobileStackLayout } from '../../../layouts/MobileStackLayout';
import { Button } from '../../../components/common/Button';
import { useCart } from '../../../hooks/useCart';
import { useAuth } from '../../../hooks/useAuth';
import { orderService } from '../../../services/orderService';
import { COLORS, RADIUS, SPACING } from '../../../styles/variables';
import { TYPOGRAPHY } from '../../../styles/typography';
import { formatCurrency } from '../../../utils/formatCurrency';

// Quy chuan 3.14: Order Confirmation
export const OrderConfirmationScreen: React.FC<{ navigation: any }> = ({ navigation }) => {
  const { items, draftShipping, subtotal, shippingFee, total, clearCart, addOrder } = useCart();
  const { user } = useAuth();
  const [paymentMethod, setPaymentMethod] = useState<'COD' | 'BANK_TRANSFER'>('COD');
  const [submitting, setSubmitting] = useState(false);

  const handleSubmitOrder = async () => {
    if (submitting) return;
    setSubmitting(true);
    try {
      const order = await orderService.createOrder({
        userId: user?.id ?? 'u-001',
        items,
        shippingInformation: draftShipping,
        paymentMethod,
      });
      addOrder(order);
      clearCart();
      navigation.replace('OrderSuccess', { order });
    } catch (err: any) {
      navigation.navigate('PaymentFailed', {
        amount: total,
        reason: err?.message || 'Thanh toán không thành công',
      });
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
          {[
            { key: 'COD', label: 'Thanh toán khi nhận hàng (COD)' },
            { key: 'BANK_TRANSFER', label: 'Chuyển khoản ngân hàng' },
          ].map((m) => (
            <TouchableOpacity
              key={m.key}
              onPress={() => setPaymentMethod(m.key as any)}
              style={[
                styles.methodOption,
                paymentMethod === m.key && styles.methodOptionActive,
              ]}
            >
              <Text style={TYPOGRAPHY.body}>{m.label}</Text>
            </TouchableOpacity>
          ))}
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
  methodOption: {
    marginTop: 10,
    padding: 12,
    borderRadius: RADIUS.button,
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  methodOptionActive: {
    borderColor: COLORS.primary,
    backgroundColor: COLORS.primarySoft,
  },
});
