import React from 'react';
import { StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { lightTap } from '../../native/haptics';
import { useResponsiveScale } from '../../theme/responsive';
import { FONT_FAMILY } from '../../theme/typography';
import { useAppTheme } from '../../theme/useAppTheme';

export type StatTone = 'default' | 'primary' | 'success' | 'warning' | 'danger';

export interface StatCardProps {
  label: string;
  value: string;
  subtitle?: string;
  tone?: StatTone;
  icon?: React.ReactNode;
  onPress?: () => void;
  className?: string;
}

export function StatCard({
  label,
  value,
  subtitle,
  tone = 'default',
  icon,
  onPress,
  className = ''
}: StatCardProps): React.JSX.Element {
  const { colors, isDark } = useAppTheme();
  const { rf } = useResponsiveScale();

  const valueColor =
    tone === 'primary'
      ? isDark
        ? '#60A5FA'
        : '#0052CC'
      : tone === 'success'
        ? isDark
          ? '#4ADE80'
          : '#15803D'
        : tone === 'warning'
          ? isDark
            ? '#FBBF24'
            : '#B45309'
          : tone === 'danger'
            ? isDark
              ? '#F87171'
              : '#DC2626'
            : colors.textPrimary;

  const body = (
    <View
      style={[
        styles.card,
        {
          backgroundColor: colors.surface,
          borderColor: isDark ? '#27272A' : '#E2E8F0'
        }
      ]}
    >
      <View style={styles.topRow}>
        <Text
          numberOfLines={1}
          style={[styles.label, { fontSize: rf(12.5), color: colors.textMuted }]}
        >
          {label}
        </Text>
        {icon ? <View>{icon}</View> : null}
      </View>
      <Text
        style={[
          styles.value,
          { fontSize: rf(22), color: valueColor }
        ]}
      >
        {value}
      </Text>
      {subtitle ? (
        <Text
          numberOfLines={1}
          style={[styles.subtitle, { fontSize: rf(12), color: colors.textMuted }]}
        >
          {subtitle}
        </Text>
      ) : null}
    </View>
  );

  if (!onPress) {
    return <View className={className}>{body}</View>;
  }

  return (
    <TouchableOpacity
      activeOpacity={0.78}
      onPress={() => {
        lightTap();
        onPress();
      }}
      className={className}
      accessibilityRole="button"
    >
      {body}
    </TouchableOpacity>
  );
}

const styles = StyleSheet.create({
  card: {
    borderRadius: 16,
    borderWidth: 1,
    padding: 14,
    overflow: 'hidden'
  },
  topRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 8
  },
  label: {
    flex: 1,
    fontFamily: FONT_FAMILY.medium
  },
  value: {
    marginTop: 6,
    fontFamily: FONT_FAMILY.bold,
    letterSpacing: -0.4,
    fontVariant: ['tabular-nums']
  },
  subtitle: {
    marginTop: 2,
    fontFamily: FONT_FAMILY.regular
  }
});
