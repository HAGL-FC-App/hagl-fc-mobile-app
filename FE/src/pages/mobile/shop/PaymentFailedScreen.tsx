import React from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { XCircle } from 'lucide-react-native';
import { MobileStackLayout } from '../../../layouts/MobileStackLayout';
import { Button } from '../../../components/common/Button';
import { COLORS, RADIUS, SPACING } from '../../../styles/variables';
import { TYPOGRAPHY } from '../../../styles/typography';
import { formatCurrency } from '../../../utils/formatCurrency';

// Quy chuan 5.3: Payment Failed
export const PaymentFailedScreen: React.FC<{ route: any; navigation: any }> = ({
  route,
  navigation,
}) => {
  const {
    amount = 0,
    reason = 'Giao dịch không thành công',
    transactionId,
  } = route.params || {};

  return (
    <MobileStackLayout title="Kết Quả Thanh Toán" onBack={() => navigation.goBack()}>
      <View style={styles.container}>
        <XCircle color={COLORS.danger} size={72} />
        <Text style={[TYPOGRAPHY.h1, { color: COLORS.danger, marginTop: 16 }]}>
          Thanh toán thất bại!
        </Text>
        <Text style={[TYPOGRAPHY.body, styles.desc]}>{reason}</Text>
        {transactionId ? (
          <Text style={[TYPOGRAPHY.caption, styles.transactionId]}>
            Mã giao dịch: {transactionId}
          </Text>
        ) : null}

        <View style={styles.card}>
          <Text style={TYPOGRAPHY.caption}>Số tiền giao dịch</Text>
          <Text style={[TYPOGRAPHY.h2, { color: COLORS.secondary }]}>
            {formatCurrency(amount)}
          </Text>
        </View>

        <View style={{ width: '100%', gap: 10 }}>
          <Button title="Thử lại" onPress={() => navigation.goBack()} />
          <Button
            title="Quay lại giỏ hàng"
            variant="outline"
            onPress={() => navigation.navigate('Cart')}
          />
        </View>
      </View>
    </MobileStackLayout>
  );
};

const styles = StyleSheet.create({
  container: { flex: 1, alignItems: 'center', justifyContent: 'center', padding: SPACING.lg },
  desc: { color: COLORS.textSecondary, textAlign: 'center', marginTop: 8, marginBottom: 20 },
  transactionId: { marginTop: -12, marginBottom: 16 },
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
