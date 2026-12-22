import React from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { CheckCircle2 } from 'lucide-react-native';
import { MobileStackLayout } from '../../../layouts/MobileStackLayout';
import { Button } from '../../../components/common/Button';
import { Order } from '../../../types/models';
import { COLORS, RADIUS, SPACING } from '../../../styles/variables';
import { TYPOGRAPHY } from '../../../styles/typography';
import { formatCurrency } from '../../../utils/formatCurrency';

// Quy chuan 3.15: Order Success
export const OrderSuccessScreen: React.FC<{ route: any; navigation: any }> = ({
  route,
  navigation,
}) => {
  const order: Order = route.params.order;

  return (
    <MobileStackLayout title="Đặt Hàng Thành Công" onBack={() => navigation.popToTop()}>
      <View style={styles.container}>
        <CheckCircle2 color={COLORS.primary} size={72} />
        <Text style={[TYPOGRAPHY.h1, { marginTop: 16 }]}>Đặt hàng thành công!</Text>
        <Text style={[TYPOGRAPHY.body, styles.subtitle]}>
          Cảm ơn bạn đã ủng hộ HAGL FC. Đơn hàng của bạn đang được xử lý.
        </Text>

        <View style={styles.card}>
          <Text style={TYPOGRAPHY.caption}>Mã đơn hàng</Text>
          <Text style={[TYPOGRAPHY.h3, { color: COLORS.secondary, marginBottom: 10 }]}>
            #{order.id}
          </Text>
          <Text style={TYPOGRAPHY.caption}>Tổng thanh toán</Text>
          <Text style={[TYPOGRAPHY.h2, { color: COLORS.secondary }]}>
            {formatCurrency(order.total)}
          </Text>
        </View>

        <View style={{ width: '100%', gap: 10 }}>
          <Button
            title="Xem đơn hàng"
            onPress={() => navigation.replace('OrderDetail', { orderId: order.id })}
          />
          <Button
            title="Tiếp tục mua sắm"
            variant="outline"
            onPress={() => navigation.popToTop()}
          />
        </View>
      </View>
    </MobileStackLayout>
  );
};

const styles = StyleSheet.create({
  container: { flex: 1, alignItems: 'center', justifyContent: 'center', padding: SPACING.lg },
  subtitle: { color: COLORS.textSecondary, textAlign: 'center', marginTop: 8, marginBottom: 20 },
  card: {
    width: '100%',
    backgroundColor: COLORS.surface,
    borderRadius: RADIUS.card,
    padding: SPACING.md,
    borderWidth: 1,
    borderColor: COLORS.border,
    marginBottom: 20,
  },
});
