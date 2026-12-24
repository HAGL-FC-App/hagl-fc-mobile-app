import React, { useState } from 'react';
import { ScrollView, StyleSheet, Text } from 'react-native';
import { MobileStackLayout } from '../../../layouts/MobileStackLayout';
import { Input } from '../../../components/common/Input';
import { Button } from '../../../components/common/Button';
import { useCart } from '../../../hooks/useCart';
import { useAuth } from '../../../hooks/useAuth';
import { shippingSchema } from '../../../utils/validation';
import { SPACING } from '../../../styles/variables';

// Quy chuan 3.13: Shipping Information
export const ShippingInfoScreen: React.FC<{ navigation: any }> = ({ navigation }) => {
  const { draftShipping, setDraftShipping } = useCart();
  const { user } = useAuth();

  const [recipientName, setRecipientName] = useState(
    draftShipping.recipientName || user?.fullName || ''
  );
  const [phone, setPhone] = useState(draftShipping.phone || user?.phone || '');
  const [address, setAddress] = useState(draftShipping.address || '');
  const [note, setNote] = useState(draftShipping.note || '');
  const [errors, setErrors] = useState<Record<string, string>>({});

  const handleNext = () => {
    const parsed = shippingSchema.safeParse({ recipientName, phone, address, note });
    if (!parsed.success) {
      const nextErr: Record<string, string> = {};
      parsed.error.issues.forEach((issue) => {
        nextErr[String(issue.path[0])] = issue.message;
      });
      setErrors(nextErr);
      return;
    }
    setErrors({});
    setDraftShipping(parsed.data);
    navigation.navigate('OrderConfirmation');
  };

  return (
    <MobileStackLayout title="Thông Tin Giao Hàng" onBack={() => navigation.goBack()}>
      <ScrollView contentContainerStyle={styles.container}>
        <Text>Đơn thử nghiệm. Hãy dùng tên, số điện thoại và địa chỉ giả lập.</Text>
        <Input
          label="Họ tên người nhận *"
          value={recipientName}
          onChangeText={setRecipientName}
          error={errors.recipientName}
        />
        <Input
          label="Số điện thoại *"
          keyboardType="phone-pad"
          value={phone}
          onChangeText={setPhone}
          error={errors.phone}
        />
        <Input
          label="Địa chỉ giao hàng *"
          value={address}
          onChangeText={setAddress}
          error={errors.address}
        />
        <Input label="Ghi chú" value={note} onChangeText={setNote} />
        <Button title="Xác nhận" onPress={handleNext} />
      </ScrollView>
    </MobileStackLayout>
  );
};

const styles = StyleSheet.create({
  container: { padding: SPACING.md },
});
