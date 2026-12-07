import React from 'react';
import { StyleSheet, Text, View, type ViewStyle } from 'react-native';
import { FONT_FAMILY } from '../../theme/typography';
import { useAppTheme } from '../../theme/useAppTheme';

export type BadgeTone =
  | 'neutral'
  | 'primary'
  | 'info'
  | 'success'
  | 'warning'
  | 'danger';

export interface BadgeProps {
  label: string;
  tone?: BadgeTone;
  className?: string;
}

function getTonePalette(
  tone: BadgeTone,
  isDark: boolean
): { bg: string; border: string; text: string } {
  switch (tone) {
    case 'primary':
      return isDark
        ? { bg: '#1E293B', border: '#334155', text: '#93C5FD' }
        : { bg: '#EFF6FF', border: '#DBEAFE', text: '#0052CC' };
    case 'info':
      return isDark
        ? { bg: '#1E293B', border: '#334155', text: '#60A5FA' }
        : { bg: '#EFF6FF', border: '#BFDBFE', text: '#2563EB' };
    case 'success':
      return isDark
        ? { bg: '#052E16', border: '#14532D', text: '#4ADE80' }
        : { bg: '#DCFCE7', border: '#BBF7D0', text: '#15803D' };
    case 'warning':
      return isDark
        ? { bg: '#451A03', border: '#78350F', text: '#FBBF24' }
        : { bg: '#FFF7ED', border: '#FED7AA', text: '#B45309' };
    case 'danger':
      return isDark
        ? { bg: '#2D1215', border: '#7F1D1D', text: '#F87171' }
        : { bg: '#FEF2F2', border: '#FECACA', text: '#DC2626' };
    case 'neutral':
    default:
      return isDark
        ? { bg: '#18181B', border: '#27272A', text: '#A1A1AA' }
        : { bg: '#F1F5F9', border: '#E2E8F0', text: '#475569' };
  }
}

export function Badge({
  label,
  tone = 'neutral',
  className = ''
}: BadgeProps): React.JSX.Element {
  const { isDark } = useAppTheme();
  const palette = getTonePalette(tone, isDark);
  const pillStyle: ViewStyle = {
    backgroundColor: palette.bg,
    borderColor: palette.border
  };

  return (
    <View style={[styles.badge, pillStyle]} className={className}>
      <Text style={[styles.text, { color: palette.text }]}>{label}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  badge: {
    alignSelf: 'flex-start',
    borderRadius: 999,
    borderWidth: 1,
    paddingHorizontal: 10,
    paddingVertical: 4
  },
  text: {
    fontFamily: FONT_FAMILY.semibold,
    fontSize: 11.5
  }
});
