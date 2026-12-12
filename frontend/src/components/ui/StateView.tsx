import React from 'react';
import { ActivityIndicator, StyleSheet, Text, View } from 'react-native';
import { AlertCircle, Inbox, RefreshCw } from 'lucide-react-native';
import { colors, radius, spacing, typography } from '../../constants/theme';
import { ActionButton } from './ActionButton';

export type StateViewKind = 'loading' | 'empty' | 'error';

export interface StateViewProps {
  kind: StateViewKind;
  title: string;
  description: string;
  actionLabel?: string;
  onAction?: () => void;
}

export function StateView({
  kind,
  title,
  description,
  actionLabel,
  onAction,
}: StateViewProps) {
  const renderIcon = () => {
    if (kind === 'loading') {
      return <ActivityIndicator size="large" color={colors.primary} />;
    }

    if (kind === 'error') {
      return <AlertCircle size={24} color={colors.error} strokeWidth={2} />;
    }

    return <Inbox size={24} color={colors.primary} strokeWidth={2} />;
  };

  const iconContainerStyle =
    kind === 'error' ? styles.iconError : styles.iconPrimary;

  return (
    <View
      accessible
      accessibilityRole={kind === 'error' ? 'alert' : 'summary'}
      style={styles.card}
    >
      <View style={[styles.iconContainer, iconContainerStyle]}>{renderIcon()}</View>

      <View style={styles.textGroup}>
        <Text style={styles.title}>{title}</Text>
        <Text style={styles.description}>{description}</Text>
      </View>

      {actionLabel && onAction ? (
        <View style={styles.actionRow}>
          <ActionButton
            label={actionLabel}
            onPress={onAction}
            variant={kind === 'error' ? 'primary' : 'secondary'}
            icon={
              kind === 'error' ? (
                <RefreshCw size={16} color={colors.onPrimary} strokeWidth={2} />
              ) : undefined
            }
          />
        </View>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: radius.lg,
    padding: spacing.xxl,
    alignItems: 'center',
    justifyContent: 'center',
    gap: spacing.lg,
  },
  iconContainer: {
    width: 52,
    height: 52,
    borderRadius: radius.full,
    alignItems: 'center',
    justifyContent: 'center',
  },
  iconPrimary: {
    backgroundColor: colors.primarySoft,
  },
  iconError: {
    backgroundColor: colors.errorSoft,
  },
  textGroup: {
    maxWidth: 460,
    alignItems: 'center',
    gap: spacing.sm,
  },
  title: {
    fontFamily: typography.sans,
    fontSize: 17,
    fontWeight: '700',
    lineHeight: 23,
    color: colors.ink,
    textAlign: 'center',
  },
  description: {
    fontFamily: typography.sans,
    fontSize: 14,
    lineHeight: 21,
    color: colors.inkSecondary,
    textAlign: 'center',
  },
  actionRow: {
    marginTop: spacing.xs,
  },
});
