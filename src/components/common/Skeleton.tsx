import React from 'react';
import { StyleSheet, View } from 'react-native';
import { COLORS, RADIUS, SPACING } from '../../styles/variables';

export const Skeleton: React.FC<{ count?: number }> = ({ count = 3 }) => {
  return (
    <View style={styles.wrap}>
      {Array.from({ length: count }).map((_, idx) => (
        <View key={idx} style={styles.card}>
          <View style={styles.titleBar} />
          <View style={styles.bodyBar} />
          <View style={[styles.bodyBar, { width: '62%' }]} />
        </View>
      ))}
    </View>
  );
};

const styles = StyleSheet.create({
  wrap: { padding: SPACING.md },
  card: {
    backgroundColor: COLORS.surface,
    borderRadius: RADIUS.card,
    padding: SPACING.md,
    marginBottom: SPACING.md,
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  titleBar: {
    height: 18,
    width: '48%',
    backgroundColor: COLORS.skeleton,
    borderRadius: 6,
    marginBottom: 12,
  },
  bodyBar: {
    height: 12,
    width: '90%',
    backgroundColor: COLORS.skeleton,
    borderRadius: 6,
    marginBottom: 8,
  },
});
