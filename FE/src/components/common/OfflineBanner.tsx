import React, { useEffect, useState } from 'react';
import { StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import NetInfo from '@react-native-community/netinfo';
import { WifiOff } from 'lucide-react-native';
import { COLORS, SPACING } from '../../styles/variables';
import { TYPOGRAPHY } from '../../styles/typography';

export const OfflineBanner: React.FC = () => {
  const [isOffline, setIsOffline] = useState(false);
  const [retrying, setRetrying] = useState(false);
  const [retryError, setRetryError] = useState(false);

  useEffect(() => {
    const unsub = NetInfo.addEventListener((state) => {
      setIsOffline(state.isConnected === false);
    });
    return () => unsub();
  }, []);

  if (!isOffline) return null;

  const retryConnection = async () => {
    setRetrying(true);
    setRetryError(false);
    try {
      const state = await NetInfo.refresh();
      setIsOffline(state.isConnected === false);
    } catch (error) {
      console.error('Không thể kiểm tra lại kết nối Internet.', error);
      setRetryError(true);
    } finally {
      setRetrying(false);
    }
  };

  return (
    <View style={styles.banner}>
      <WifiOff color={COLORS.textOnDark} size={16} />
      <View style={styles.copy}>
        <Text style={[TYPOGRAPHY.caption, styles.text]}>
          {retryError
            ? 'Không thể kiểm tra kết nối. Vui lòng thử lại.'
            : 'Không có kết nối Internet • Đang hiển thị dữ liệu bộ nhớ đệm'}
        </Text>
      </View>
      <TouchableOpacity
        accessibilityRole="button"
        disabled={retrying}
        onPress={() => void retryConnection()}
        style={styles.retry}
      >
        <Text style={styles.retryText}>{retrying ? 'Đang thử...' : 'Thử lại'}</Text>
      </TouchableOpacity>
    </View>
  );
};

const styles = StyleSheet.create({
  banner: {
    backgroundColor: COLORS.danger,
    paddingVertical: 8,
    paddingHorizontal: SPACING.md,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 8,
  },
  copy: { flex: 1 },
  retry: { paddingVertical: 5, paddingHorizontal: 7 },
  retryText: { color: COLORS.textOnDark, fontSize: 12, fontWeight: '700' },
  text: {
    color: COLORS.textOnDark,
  },
});
