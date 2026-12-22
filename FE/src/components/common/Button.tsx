import React from 'react';
import {
  ActivityIndicator,
  StyleSheet,
  Text,
  TouchableOpacity,
  ViewStyle,
} from 'react-native';
import { COLORS, LAYOUT, RADIUS } from '../../styles/variables';
import { TYPOGRAPHY } from '../../styles/typography';

interface ButtonProps {
  title: string;
  onPress: () => void;
  variant?: 'primary' | 'secondary' | 'danger' | 'outline';
  loading?: boolean;
  disabled?: boolean;
  style?: ViewStyle;
}

export const Button: React.FC<ButtonProps> = ({
  title,
  onPress,
  variant = 'primary',
  loading = false,
  disabled = false,
  style,
}) => {
  const isDisabled = disabled || loading;

  const bgColor =
    variant === 'primary'
      ? COLORS.primary
      : variant === 'secondary'
      ? COLORS.secondary
      : variant === 'danger'
      ? COLORS.danger
      : 'transparent';

  const textColor =
    variant === 'primary'
      ? COLORS.secondary
      : variant === 'outline'
      ? COLORS.secondary
      : COLORS.textOnDark;

  return (
    <TouchableOpacity
      activeOpacity={0.82}
      disabled={isDisabled}
      onPress={onPress}
      style={[
        styles.button,
        { backgroundColor: bgColor },
        variant === 'outline' && styles.outline,
        isDisabled && styles.disabled,
        style,
      ]}
    >
      {loading ? (
        <ActivityIndicator color={textColor} />
      ) : (
        <Text style={[TYPOGRAPHY.button, { color: textColor }]}>{title}</Text>
      )}
    </TouchableOpacity>
  );
};

const styles = StyleSheet.create({
  button: {
    minHeight: LAYOUT.minTouchTarget,
    borderRadius: RADIUS.button,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 16,
  },
  outline: {
    borderWidth: 1.5,
    borderColor: COLORS.secondary,
  },
  disabled: {
    opacity: 0.5,
  },
});
