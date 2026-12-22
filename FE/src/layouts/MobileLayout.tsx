import React from 'react';
import { SafeAreaView, StyleSheet, View } from 'react-native';
import { OfflineBanner } from '../components/common/OfflineBanner';
import { COLORS } from '../styles/variables';

export const MobileLayout: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  return (
    <SafeAreaView style={styles.safe}>
      <OfflineBanner />
      <View style={styles.body}>{children}</View>
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  safe: {
    flex: 1,
    backgroundColor: COLORS.secondary,
  },
  body: {
    flex: 1,
    backgroundColor: COLORS.background,
  },
});
