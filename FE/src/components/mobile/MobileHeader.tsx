import React from 'react';
import { StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { ChevronLeft, User as UserIcon } from 'lucide-react-native';
import { COLORS, SPACING } from '../../styles/variables';
import { TYPOGRAPHY } from '../../styles/typography';

interface MobileHeaderProps {
  title: string;
  subtitle?: string;
  canGoBack?: boolean;
  onBack?: () => void;
  rightSlot?: React.ReactNode;
  onProfilePress?: () => void;
}

export const MobileHeader: React.FC<MobileHeaderProps> = ({
  title,
  subtitle = 'HAGL FC',
  canGoBack = false,
  onBack,
  rightSlot,
  onProfilePress,
}) => {
  return (
    <View style={styles.header}>
      <View style={styles.left}>
        {canGoBack && onBack ? (
          <TouchableOpacity onPress={onBack} style={styles.backBtn} accessibilityLabel="Quay lại">
            <ChevronLeft color={COLORS.textPrimary} size={24} />
          </TouchableOpacity>
        ) : null}
        <View style={styles.crestBadge}>
          <Text style={styles.crestText}>HAGL</Text>
        </View>
        <View style={{ flexShrink: 1 }}>
          {!canGoBack && subtitle ? (
            <Text style={styles.eyebrow} numberOfLines={1}>
              {subtitle}
            </Text>
          ) : null}
          <Text style={[TYPOGRAPHY.h3, { color: COLORS.textPrimary }]} numberOfLines={1}>
            {title}
          </Text>
        </View>
      </View>

      <View style={styles.right}>
        {rightSlot ? rightSlot : null}
        {onProfilePress ? (
          <TouchableOpacity
            onPress={onProfilePress}
            style={styles.avatarBtn}
            accessibilityLabel="Tài khoản"
          >
            <UserIcon color="#FFFFFF" size={16} />
          </TouchableOpacity>
        ) : !rightSlot ? (
          <View style={styles.avatarBtn}>
            <UserIcon color="#FFFFFF" size={16} />
          </View>
        ) : null}
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  header: {
    backgroundColor: COLORS.surface,
    paddingHorizontal: SPACING.md,
    paddingVertical: 12,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    borderBottomWidth: 1,
    borderBottomColor: COLORS.border,
  },
  left: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    flex: 1,
  },
  right: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  backBtn: {
    padding: 4,
    marginLeft: -4,
  },
  crestBadge: {
    width: 32,
    height: 32,
    borderRadius: 16,
    backgroundColor: COLORS.primary,
    borderWidth: 2,
    borderColor: COLORS.secondary,
    alignItems: 'center',
    justifyContent: 'center',
  },
  crestText: {
    fontSize: 8,
    fontWeight: '800',
    color: COLORS.secondary,
  },
  eyebrow: {
    fontSize: 10,
    fontWeight: '700',
    color: COLORS.primaryDark,
    letterSpacing: 0.4,
    textTransform: 'uppercase',
  },
  avatarBtn: {
    width: 34,
    height: 34,
    borderRadius: 17,
    backgroundColor: COLORS.goldBrown,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
