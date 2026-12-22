import React, { useEffect } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { useNotificationStore } from '../../store/notificationStore';
import { COLORS, RADIUS, SPACING } from '../../styles/variables';
import { TYPOGRAPHY } from '../../styles/typography';

export const Toast: React.FC = () => {
  const { toast, hideToast } = useNotificationStore();

  useEffect(() => {
    if (!toast) return;
    const timer = setTimeout(hideToast, 2600);
    return () => clearTimeout(timer);
  }, [toast, hideToast]);

  if (!toast) return null;

  const bg =
    toast.type === 'ERROR'
      ? COLORS.danger
      : toast.type === 'INFO'
      ? COLORS.secondary
      : COLORS.success;

  return (
    <View style={[styles.container, { backgroundColor: bg }]}>
      <Text style={[TYPOGRAPHY.body, styles.text]}>{toast.message}</Text>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    position: 'absolute',
    bottom: 82,
    left: SPACING.md,
    right: SPACING.md,
    paddingVertical: 12,
    paddingHorizontal: 16,
    borderRadius: RADIUS.button,
    zIndex: 999,
  },
  text: {
    color: COLORS.textOnDark,
    textAlign: 'center',
  },
});
