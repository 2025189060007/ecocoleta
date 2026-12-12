import React from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { colors, spacing, typography } from '../../constants/theme';

export interface SectionHeaderProps {
  title: string;
  subtitle?: string;
  rightSlot?: React.ReactNode;
}

export function SectionHeader({ title, subtitle, rightSlot }: SectionHeaderProps) {
  return (
    <View style={styles.container}>
      <View style={styles.textBlock}>
        <Text accessibilityRole="header" style={styles.title}>
          {title}
        </Text>
        {subtitle ? <Text style={styles.subtitle}>{subtitle}</Text> : null}
      </View>
      {rightSlot ? <View style={styles.rightSlot}>{rightSlot}</View> : null}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flexDirection: 'row',
    alignItems: 'flex-end',
    justifyContent: 'space-between',
    gap: spacing.lg,
    flexWrap: 'wrap',
  },
  textBlock: {
    flex: 1,
    minWidth: 220,
    gap: spacing.xs,
  },
  title: {
    fontFamily: typography.sans,
    fontSize: 20,
    fontWeight: '700',
    lineHeight: 26,
    color: colors.ink,
    letterSpacing: -0.3,
  },
  subtitle: {
    fontFamily: typography.sans,
    fontSize: 14,
    lineHeight: 21,
    color: colors.inkSecondary,
  },
  rightSlot: {
    flexShrink: 0,
  },
});
