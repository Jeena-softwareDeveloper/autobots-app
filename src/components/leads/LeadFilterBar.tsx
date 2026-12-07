import React from 'react';
import { ScrollView, StyleSheet, Text, TouchableOpacity } from 'react-native';
import { BOT_BRAND } from '../../config/brand';
import { lightTap } from '../../native/haptics';
import { useResponsiveScale } from '../../theme/responsive';
import { FONT_FAMILY } from '../../theme/typography';
import { useAppTheme } from '../../theme/useAppTheme';
import type { LeadStatus } from '../../types/lead.types';

export type LeadFilterValue = 'ALL' | LeadStatus;

export interface LeadFilterBarProps {
  value: LeadFilterValue;
  onChange: (next: LeadFilterValue) => void;
}

const FILTER_OPTIONS: Array<{ label: string; value: LeadFilterValue }> = [
  { label: 'All', value: 'ALL' },
  { label: 'New', value: 'NEW' },
  { label: `${BOT_BRAND.name} Active`, value: 'AI_CHATTING' },
  { label: 'Needs attention', value: 'HOT' },
  { label: 'Converted', value: 'CONVERTED' }
];

export function LeadFilterBar({
  value,
  onChange
}: LeadFilterBarProps): React.JSX.Element {
  const { colors, isDark } = useAppTheme();
  const { rf } = useResponsiveScale();

  return (
    <ScrollView
      horizontal
      showsHorizontalScrollIndicator={false}
      overScrollMode="never"
      contentContainerStyle={styles.row}
    >
      {FILTER_OPTIONS.map((option) => {
        const active = value === option.value;
        return (
          <TouchableOpacity
            key={option.value}
            activeOpacity={0.78}
            onPress={() => {
              lightTap();
              onChange(option.value);
            }}
            style={[
              styles.chip,
              {
                backgroundColor: active
                  ? '#0052CC'
                  : isDark
                    ? '#18181B'
                    : '#F1F5F9',
                borderColor: active ? '#0052CC' : colors.border
              }
            ]}
            accessibilityRole="button"
            accessibilityState={{ selected: active }}
          >
            <Text
              numberOfLines={1}
              style={[
                styles.chipText,
                {
                  fontSize: rf(13),
                  color: active ? '#FFFFFF' : colors.textSecondary
                }
              ]}
            >
              {option.label}
            </Text>
          </TouchableOpacity>
        );
      })}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    gap: 8,
    paddingVertical: 4
  },
  chip: {
    minHeight: 44,
    borderRadius: 999,
    borderWidth: 1,
    paddingHorizontal: 14,
    alignItems: 'center',
    justifyContent: 'center'
  },
  chipText: {
    fontFamily: FONT_FAMILY.semibold
  }
});
