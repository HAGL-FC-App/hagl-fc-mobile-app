import React, { useState } from 'react';
import { ScrollView, StyleSheet, Text, View } from 'react-native';
import { MobileStackLayout } from '../../../layouts/MobileStackLayout';
import { Input } from '../../../components/common/Input';
import { Button } from '../../../components/common/Button';
import { useAuth } from '../../../hooks/useAuth';
import { changePasswordSchema, STRONG_PASSWORD_MESSAGE } from '../../../utils/validation';
import { useNotificationStore } from '../../../store/notificationStore';
import { SPACING } from '../../../styles/variables';
import { TYPOGRAPHY } from '../../../styles/typography';

// Quy chuan 3.22: Change Password - PATCH /auth/change-password
export const ChangePasswordScreen: React.FC<{ navigation: any }> = ({ navigation }) => {
  const { changePassword } = useAuth();
  const { showToast } = useNotificationStore();

  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [saving, setSaving] = useState(false);

  const handleSubmit = async () => {
    const parsed = changePasswordSchema.safeParse({
      currentPassword,
      newPassword,
      confirmPassword,
    });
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
      await changePassword(parsed.data.currentPassword, parsed.data.newPassword);
      showToast('Đổi mật khẩu thành công');
      navigation.goBack();
    } catch (error) {
      showToast(
        error instanceof Error ? error.message : 'Đổi mật khẩu thất bại. Vui lòng thử lại.',
        'ERROR'
      );
    } finally {
      setSaving(false);
    }
  };

  return (
    <MobileStackLayout title="Đổi Mật Khẩu" onBack={() => navigation.goBack()}>
      <ScrollView contentContainerStyle={styles.container}>
        <Input
          label="Mật khẩu hiện tại *"
          value={currentPassword}
          onChangeText={setCurrentPassword}
          secureTextEntry
          error={errors.currentPassword}
        />
        <Input
          label="Mật khẩu mới *"
          value={newPassword}
          onChangeText={setNewPassword}
          secureTextEntry
          error={errors.newPassword}
        />
        <Input
          label="Xác nhận mật khẩu mới *"
          value={confirmPassword}
          onChangeText={setConfirmPassword}
          secureTextEntry
          error={errors.confirmPassword}
        />

        <View style={styles.hintBox}>
          <Text style={TYPOGRAPHY.caption}>{STRONG_PASSWORD_MESSAGE}</Text>
        </View>

        <Button title="Xác nhận đổi mật khẩu" loading={saving} onPress={handleSubmit} />
      </ScrollView>
    </MobileStackLayout>
  );
};

const styles = StyleSheet.create({
  container: { padding: SPACING.md },
  hintBox: { marginBottom: SPACING.md },
});
