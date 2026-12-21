import React from 'react';
import { ScrollView, StyleSheet, Switch, Text, View } from 'react-native';
import { MobileStackLayout } from '../../../layouts/MobileStackLayout';
import { useAuth } from '../../../hooks/useAuth';
import { useNotificationStore } from '../../../store/notificationStore';
import { COLORS, RADIUS, SPACING } from '../../../styles/variables';
import { TYPOGRAPHY } from '../../../styles/typography';

// Quy chuan 3.20 & 3.21: Settings & Notification Settings
export const SettingsScreen: React.FC<{ navigation: any }> = ({ navigation }) => {
  const { user, updateUser } = useAuth();
  const { showToast } = useNotificationStore();

  const settings = user?.notificationSettings ?? {
    news: true,
    matches: true,
    clubActivities: false,
  };

  const toggleSetting = (key: keyof typeof settings) => {
    const next = { ...settings, [key]: !settings[key] };
    updateUser({ notificationSettings: next });
    showToast('Đã lưu cài đặt thông báo');
  };

  return (
    <MobileStackLayout title="Cài Đặt" onBack={() => navigation.goBack()}>
      <ScrollView contentContainerStyle={styles.container}>
        <View style={styles.card}>
          <Text style={[TYPOGRAPHY.h3, { marginBottom: 10 }]}>Cài đặt thông báo</Text>

          <View style={styles.row}>
            <Text style={TYPOGRAPHY.body}>Thông báo tin tức</Text>
            <Switch
              value={settings.news}
              onValueChange={() => toggleSetting('news')}
              trackColor={{ true: COLORS.primary }}
            />
          </View>

          <View style={styles.row}>
            <Text style={TYPOGRAPHY.body}>Thông báo trận đấu</Text>
            <Switch
              value={settings.matches}
              onValueChange={() => toggleSetting('matches')}
              trackColor={{ true: COLORS.primary }}
            />
          </View>

          <View style={styles.row}>
            <Text style={TYPOGRAPHY.body}>Thông báo hoạt động CLB</Text>
            <Switch
              value={settings.clubActivities}
              onValueChange={() => toggleSetting('clubActivities')}
              trackColor={{ true: COLORS.primary }}
            />
          </View>
        </View>

        <View style={styles.card}>
          <Text style={TYPOGRAPHY.h3}>Thông tin ứng dụng</Text>
          <Text style={[TYPOGRAPHY.caption, { marginTop: 6 }]}>
            Ngôn ngữ: Tiếng Việt • Phiên bản: 1.0.0 (MVP)
          </Text>
        </View>
      </ScrollView>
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
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: 10,
    borderTopWidth: 1,
    borderTopColor: COLORS.border,
  },
});
