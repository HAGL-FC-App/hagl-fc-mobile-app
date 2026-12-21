import { TextStyle } from 'react-native';
import { COLORS } from './variables';

export const FONT_FAMILY = {
  regular: 'BeVietnamPro_400Regular',
  medium: 'BeVietnamPro_500Medium',
  semiBold: 'BeVietnamPro_600SemiBold',
  bold: 'BeVietnamPro_700Bold',
};

export const TYPOGRAPHY: Record<string, TextStyle> = {
  h1: {
    fontFamily: FONT_FAMILY.bold,
    fontSize: 22,
    lineHeight: 30,
    color: COLORS.textPrimary,
  },
  h2: {
    fontFamily: FONT_FAMILY.bold,
    fontSize: 18,
    lineHeight: 26,
    color: COLORS.textPrimary,
  },
  h3: {
    fontFamily: FONT_FAMILY.semiBold,
    fontSize: 15,
    lineHeight: 22,
    color: COLORS.textPrimary,
  },
  body: {
    fontFamily: FONT_FAMILY.regular,
    fontSize: 14,
    lineHeight: 20,
    color: COLORS.textPrimary,
  },
  caption: {
    fontFamily: FONT_FAMILY.medium,
    fontSize: 12,
    lineHeight: 16,
    color: COLORS.textSecondary,
  },
  button: {
    fontFamily: FONT_FAMILY.semiBold,
    fontSize: 14,
    lineHeight: 20,
  },
};
