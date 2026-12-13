import React from 'react';
import { StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { ChevronLeft } from 'lucide-react-native';
import { COLORS, SPACING } from '../../styles/variables';
import { TYPOGRAPHY } from '../../styles/typography';

interface MobileHeaderProps {
  title: string;
  subtitle?: string;
  canGoBack?: boolean;
  onBack?: () => void;
  rightSlot?: React.ReactNode;
}

export const MobileHeader: React.FC<MobileHeaderProps> = ({
  title,
  subtitle,
  canGoBack = false,
  onBack,
  rightSlot,
}) => {
  return (
    <View style={styles.header}>
      <View style={styles.left}>
        {canGoBack && onBack ? (
          <TouchableOpacity onPress={onBack} style={styles.backBtn} accessibilityLabel="Quay lại">
            <ChevronLeft color={COLORS.textOnDark} size={24} />
          </TouchableOpacity>
        ) : null}
        <View>
          <Text style={[TYPOGRAPHY.h3, { color: COLORS.textOnDark }]}>{title}</Text>
          {subtitle ? (
            <Text style={[TYPOGRAPHY.caption, { color: COLORS.primary }]}>{subtitle}</Text>
          ) : null}
        </View>
      </View>
      {rightSlot ? <View>{rightSlot}</View> : null}
    </View>
  );
};

const styles = StyleSheet.create({
  header: {
    backgroundColor: COLORS.secondary,
    paddingHorizontal: SPACING.md,
    paddingVertical: 14,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  left: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  backBtn: {
    padding: 4,
    marginRight: 4,
  },
});
