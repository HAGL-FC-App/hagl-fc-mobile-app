import React, { useState } from 'react';
import { ScrollView, StyleSheet } from 'react-native';
import { MobileStackLayout } from '../../../layouts/MobileStackLayout';
import { Input } from '../../../components/common/Input';
import { Button } from '../../../components/common/Button';
import { useAuth } from '../../../hooks/useAuth';
import { editProfileSchema } from '../../../utils/validation';
import { useNotificationStore } from '../../../store/notificationStore';
import { SPACING } from '../../../styles/variables';

// Quy chuan 3.19: Header "Chỉnh Sửa Hồ Sơ"
export const EditProfileScreen: React.FC<{ navigation: any }> = ({ navigation }) => {
  const { user, saveProfile } = useAuth();
  const { showToast } = useNotificationStore();

  const [fullName, setFullName] = useState(user?.fullName ?? '');
  const [email, setEmail] = useState(user?.email ?? '');
  const [phone, setPhone] = useState(user?.phone ?? '');
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [saving, setSaving] = useState(false);

  const handleSave = async () => {
    const parsed = editProfileSchema.safeParse({ fullName, email, phone });
    if (!parsed.success) {
      const nextErr: Record<string, string> = {};
      parsed.error.issues.forEach((i) => {
        nextErr[String(i.path[0])] = i.message;
      });
      setErrors(nextErr);
      return;
    }

    setErrors({});
    setSaving(true);
    try {
      await saveProfile(parsed.data);
      showToast('Đã cập nhật thông tin cá nhân');
      navigation.goBack();
    } catch {
      showToast('Cập nhật thất bại. Dữ liệu vẫn được giữ lại.', 'ERROR');
    } finally {
      setSaving(false);
    }
  };

  return (
    <MobileStackLayout title="Chỉnh Sửa Hồ Sơ" onBack={() => navigation.goBack()}>
      <ScrollView contentContainerStyle={styles.container}>
        <Input label="Họ và tên *" value={fullName} onChangeText={setFullName} error={errors.fullName} />
        <Input label="Email *" value={email} onChangeText={setEmail} error={errors.email} />
        <Input label="Số điện thoại *" value={phone} onChangeText={setPhone} error={errors.phone} />
        <Button title="Lưu" loading={saving} onPress={handleSave} style={{ marginBottom: 10 }} />
        <Button title="Hủy" variant="outline" onPress={() => navigation.goBack()} />
      </ScrollView>
    </MobileStackLayout>
  );
};

const styles = StyleSheet.create({
  container: { padding: SPACING.md },
});
