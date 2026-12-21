import React from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { AlertTriangle, Inbox } from 'lucide-react-native';
import { COLORS, SPACING } from '../../styles/variables';
import { TYPOGRAPHY } from '../../styles/typography';
import { Button } from './Button';

interface EmptyStateProps {
  title: string;
  description: string;
  actionLabel?: string;
  onAction?: () => void;
  isError?: boolean;
}

export const EmptyState: React.FC<EmptyStateProps> = ({
  title,
  description,
  actionLabel,
  onAction,
  isError = false,
}) => {
  return (
    <View style={styles.container}>
      <View style={[styles.icon, isError && styles.errorIcon]}>
        {isError ? (
          <AlertTriangle color={COLORS.danger} size={22} />
        ) : (
          <Inbox color={COLORS.secondaryLight} size={22} />
        )}
      </View>
      <Text style={[TYPOGRAPHY.h3, isError && { color: COLORS.danger }]}>{title}</Text>
      <Text style={[TYPOGRAPHY.body, styles.desc]}>{description}</Text>
      {actionLabel && onAction ? (
        <Button title={actionLabel} onPress={onAction} variant={isError ? 'danger' : 'primary'} />
      ) : null}
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    padding: SPACING.xl,
    alignItems: 'center',
    justifyContent: 'center',
  },
  icon: {
    width: 44,
    height: 44,
    borderRadius: 22,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#EFF3FA',
    marginBottom: SPACING.sm,
  },
  errorIcon: {
    backgroundColor: COLORS.dangerSoft,
  },
  desc: {
    color: COLORS.textSecondary,
    textAlign: 'center',
    marginTop: SPACING.sm,
    marginBottom: SPACING.md,
  },
});
