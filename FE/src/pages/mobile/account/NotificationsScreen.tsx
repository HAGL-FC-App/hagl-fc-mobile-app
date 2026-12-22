import React, { useEffect, useState } from 'react';
import { ScrollView, StyleSheet, Text, View } from 'react-native';
import { MobileStackLayout } from '../../../layouts/MobileStackLayout';
import { EmptyState } from '../../../components/common/EmptyState';
import { notificationService } from '../../../services/notificationService';
import { AppNotification } from '../../../types/models';
import { COLORS, RADIUS, SPACING } from '../../../styles/variables';
import { TYPOGRAPHY } from '../../../styles/typography';
import { formatDateTime } from '../../../utils/formatDate';

export const NotificationsScreen: React.FC<{ navigation: any }> = ({ navigation }) => {
  const [list, setList] = useState<AppNotification[]>([]);

  useEffect(() => {
    notificationService.getNotifications().then(setList);
  }, []);

  return (
    <MobileStackLayout title="Thông Báo" onBack={() => navigation.goBack()}>
      {list.length === 0 ? (
        <EmptyState title="Chưa có thông báo" description="Các cập nhật mới từ CLB sẽ hiển thị tại đây." />
      ) : (
        <ScrollView contentContainerStyle={{ padding: SPACING.md }}>
          {list.map((item) => (
            <View key={item.id} style={styles.card}>
              <Text style={TYPOGRAPHY.h3}>{item.title}</Text>
              <Text style={[TYPOGRAPHY.body, { marginTop: 4 }]}>{item.body}</Text>
              <Text style={[TYPOGRAPHY.caption, { marginTop: 6 }]}>
                {formatDateTime(item.createdAt)}
              </Text>
            </View>
          ))}
        </ScrollView>
      )}
    </MobileStackLayout>
  );
};

const styles = StyleSheet.create({
  card: {
    backgroundColor: COLORS.surface,
    borderRadius: RADIUS.card,
    padding: SPACING.md,
    borderWidth: 1,
    borderColor: COLORS.border,
    marginBottom: SPACING.md,
  },
});
