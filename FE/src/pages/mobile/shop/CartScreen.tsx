import React from 'react';
import { ScrollView, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { MobileStackLayout } from '../../../layouts/MobileStackLayout';
import { EmptyState } from '../../../components/common/EmptyState';
import { Button } from '../../../components/common/Button';
import { useCart } from '../../../hooks/useCart';
import { useAuth } from '../../../hooks/useAuth';
import { COLORS, RADIUS, SPACING } from '../../../styles/variables';
import { TYPOGRAPHY } from '../../../styles/typography';
import { formatCurrency } from '../../../utils/formatCurrency';

export const CartScreen: React.FC<{ navigation: any }> = ({ navigation }) => {
  const { items, subtotal, shippingFee, total, updateQuantity, removeItem } = useCart();
  const { isAuthenticated } = useAuth();

  const handleCheckout = () => {
    if (!isAuthenticated) {
      navigation.navigate('Login', { redirectTo: 'ShippingInfo' });
      return;
    }
    navigation.navigate('ShippingInfo');
  };

  return (
    <MobileStackLayout title="Giỏ Hàng" onBack={() => navigation.goBack()}>
      {items.length === 0 ? (
        <EmptyState
          title="Giỏ hàng của bạn đang trống"
          description="Hãy khám phá các sản phẩm áo đấu và phụ kiện cổ động chính hãng của HAGL FC."
          actionLabel="Khám phá cửa hàng"
          onAction={() => navigation.goBack()}
        />
      ) : (
        <View style={{ flex: 1 }}>
          <ScrollView contentContainerStyle={{ padding: SPACING.md }}>
            <View style={styles.freeshipBox}>
              <Text style={[TYPOGRAPHY.caption, { color: COLORS.secondary }]}>
                {subtotal >= 500000
                  ? 'Tuyệt vời! Đơn hàng của bạn đã được Miễn phí vận chuyển.'
                  : `Mua thêm ${formatCurrency(500000 - subtotal)} để được miễn phí vận chuyển.`}
              </Text>
            </View>

            {items.map((item) => (
              <View key={`${item.productId}-${item.variantId}`} style={styles.card}>
                <Text style={TYPOGRAPHY.h3}>{item.productName}</Text>
                <Text style={TYPOGRAPHY.caption}>Phân loại: Size {item.variantLabel}</Text>
                <Text style={[TYPOGRAPHY.body, { color: COLORS.secondary, marginTop: 4, fontWeight: '700' }]}>
                  {formatCurrency(item.unitPrice)}
                </Text>
                <View style={styles.qtyRow}>
                  <TouchableOpacity
                    style={styles.qtyBtn}
                    onPress={() => updateQuantity(item.productId, item.variantId, -1)}
                  >
                    <Text>-</Text>
                  </TouchableOpacity>
                  <Text style={TYPOGRAPHY.h3}>{item.quantity}</Text>
                  <TouchableOpacity
                    style={styles.qtyBtn}
                    onPress={() => updateQuantity(item.productId, item.variantId, 1)}
                  >
                    <Text>+</Text>
                  </TouchableOpacity>
                  <TouchableOpacity
                    style={{ marginLeft: 'auto' }}
                    onPress={() => removeItem(item.productId, item.variantId)}
                  >
                    <Text style={{ color: COLORS.danger, fontWeight: '600' }}>Xóa</Text>
                  </TouchableOpacity>
                </View>
              </View>
            ))}
          </ScrollView>

          <View style={styles.footer}>
            <View style={styles.summaryLine}>
              <Text style={TYPOGRAPHY.body}>Tạm tính</Text>
              <Text style={TYPOGRAPHY.body}>{formatCurrency(subtotal)}</Text>
            </View>
            <View style={styles.summaryLine}>
              <Text style={TYPOGRAPHY.body}>Phí vận chuyển</Text>
              <Text style={TYPOGRAPHY.body}>
                {shippingFee === 0 ? 'Miễn phí' : formatCurrency(shippingFee)}
              </Text>
            </View>
            <View style={[styles.summaryLine, { marginTop: 6, marginBottom: 12 }]}>
              <Text style={TYPOGRAPHY.h3}>Tổng cộng</Text>
              <Text style={[TYPOGRAPHY.h2, { color: COLORS.secondary }]}>
                {formatCurrency(total)}
              </Text>
            </View>
            <Button title="Tiến hành đặt hàng" onPress={handleCheckout} />
          </View>
        </View>
      )}
    </MobileStackLayout>
  );
};

const styles = StyleSheet.create({
  freeshipBox: {
    backgroundColor: COLORS.primarySoft,
    padding: 12,
    borderRadius: RADIUS.button,
    marginBottom: SPACING.md,
  },
  card: {
    backgroundColor: COLORS.surface,
    borderRadius: RADIUS.card,
    padding: SPACING.md,
    borderWidth: 1,
    borderColor: COLORS.border,
    marginBottom: SPACING.md,
  },
  qtyRow: { flexDirection: 'row', alignItems: 'center', gap: 12, marginTop: 10 },
  qtyBtn: {
    width: 34,
    height: 34,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: COLORS.border,
    alignItems: 'center',
    justifyContent: 'center',
  },
  footer: {
    backgroundColor: COLORS.surface,
    padding: SPACING.md,
    borderTopWidth: 1,
    borderTopColor: COLORS.border,
  },
  summaryLine: { flexDirection: 'row', justifyContent: 'space-between', marginBottom: 4 },
});
