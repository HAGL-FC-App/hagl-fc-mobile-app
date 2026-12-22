import React, { useState } from 'react';
import { ScrollView, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { Camera, ShieldCheck, User as UserIcon } from 'lucide-react-native';
import { MobileStackLayout } from '../../../layouts/MobileStackLayout';
import { Input } from '../../../components/common/Input';
import { Button } from '../../../components/common/Button';
import { useAuth } from '../../../hooks/useAuth';
import { editProfileSchema } from '../../../utils/validation';
import { useNotificationStore } from '../../../store/notificationStore';
import { COLORS, RADIUS, SPACING } from '../../../styles/variables';
import { TYPOGRAPHY } from '../../../styles/typography';

// Quy chuan 3.19 & Page 13 Mockup: Header "Chỉnh Sửa Hồ Sơ"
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
        {/* Banner bao mat theo Page 13 mockup */}
        <View style={styles.securityBar}>
          <ShieldCheck color={COLORS.goldBrown} size={18} />
          <Text style={[TYPOGRAPHY.caption, { flex: 1 }]}>
            Thông tin hội viên được bảo mật theo chính sách HAGL FC
          </Text>
          <TouchableOpacity onPress={handleSave} disabled={saving}>
            <Text style={{ color: COLORS.primaryDark, fontWeight: '700' }}>Lưu</Text>
          </TouchableOpacity>
        </View>

        {/* Card Avatar theo Page 13 mockup */}
        <View style={styles.avatarCard}>
          <View style={styles.avatarWrap}>
            <View style={styles.avatarCircle}>
              <UserIcon color={COLORS.secondary} size={42} />
            </View>
            <View style={styles.cameraBtn}>
              <Camera color={COLORS.textPrimary} size={14} />
            </View>
          </View>
          <Text style={[TYPOGRAPHY.h2, { marginTop: 10 }]}>
            {fullName || user?.fullName || 'Hội viên HAGL'}
          </Text>
          <View style={styles.memberBadge}>
            <Text style={styles.memberBadgeText}>
              ★ HỘI VIÊN {user?.membershipLevel ?? 'STANDARD'} - HAGL FC
            </Text>
          </View>
        </View>

        <View style={styles.formCard}>
          <Input
            label="Họ và tên *"
            value={fullName}
            onChangeText={setFullName}
            error={errors.fullName}
          />
          <Input
            label="Số điện thoại *"
            value={phone}
            onChangeText={setPhone}
            keyboardType="phone-pad"
            error={errors.phone}
          />
          <Input
            label="Email *"
            value={email}
            onChangeText={setEmail}
            autoCapitalize="none"
            keyboardType="email-address"
            error={errors.email}
          />
        </View>

        <Button
          title="Lưu thay đổi"
          loading={saving}
          onPress={handleSave}
          style={{ marginBottom: 10 }}
        />
        <Button title="Hủy bỏ" variant="outline" onPress={() => navigation.goBack()} />
      </ScrollView>
    </MobileStackLayout>
  );
};

const styles = StyleSheet.create({
  container: { padding: SPACING.md, paddingBottom: SPACING.xl },
  securityBar: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    backgroundColor: COLORS.surface,
    borderRadius: RADIUS.button,
    padding: 12,
    borderWidth: 1,
    borderColor: COLORS.border,
    marginBottom: SPACING.md,
  },
  avatarCard: {
    backgroundColor: COLORS.primaryWarm,
    borderRadius: RADIUS.card,
    padding: SPACING.lg,
    alignItems: 'center',
    borderWidth: 1,
    borderColor: '#FDE68A',
    marginBottom: SPACING.md,
  },
  avatarWrap: { position: 'relative' },
  avatarCircle: {
    width: 88,
    height: 88,
    borderRadius: 44,
    backgroundColor: COLORS.primary,
    borderWidth: 3,
    borderColor: '#FFFFFF',
    alignItems: 'center',
    justifyContent: 'center',
  },
  cameraBtn: {
    position: 'absolute',
    right: 0,
    bottom: 0,
    width: 28,
    height: 28,
    borderRadius: 14,
    backgroundColor: COLORS.primary,
    borderWidth: 2,
    borderColor: '#FFFFFF',
    alignItems: 'center',
    justifyContent: 'center',
  },
  memberBadge: {
    marginTop: 6,
    backgroundColor: COLORS.primarySoft,
    paddingHorizontal: 12,
    paddingVertical: 4,
    borderRadius: RADIUS.pill,
  },
  memberBadgeText: { fontSize: 10, fontWeight: '800', color: COLORS.primaryDark },
  formCard: {
    backgroundColor: COLORS.surface,
    borderRadius: RADIUS.card,
    padding: SPACING.md,
    borderWidth: 1,
    borderColor: COLORS.border,
    marginBottom: SPACING.md,
  },
});
