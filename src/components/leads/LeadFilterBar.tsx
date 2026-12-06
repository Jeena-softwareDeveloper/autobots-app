import React from 'react';
import { Pressable, ScrollView, Text } from 'react-native';
import { BOT_BRAND } from '../../config/brand';
import { lightTap } from '../../native/haptics';
import type { LeadStatus } from '../../types/lead.types';

export type LeadFilterValue = 'ALL' | LeadStatus;

export interface LeadFilterBarProps {
  value: LeadFilterValue;
  onChange: (next: LeadFilterValue) => void;
}

const FILTER_OPTIONS: Array<{ label: string; value: LeadFilterValue }> = [
  { label: 'All', value: 'ALL' },
  { label: 'New', value: 'NEW' },
  { label: `${BOT_BRAND.name} chatting`, value: 'AI_CHATTING' },
  { label: 'Hot', value: 'HOT' },
  { label: 'Converted', value: 'CONVERTED' }
];

export function LeadFilterBar({
  value,
  onChange
}: LeadFilterBarProps): React.JSX.Element {
  return (
    <ScrollView
      horizontal
      showsHorizontalScrollIndicator={false}
      contentContainerClassName="gap-2 py-1"
    >
      {FILTER_OPTIONS.map((option) => {
        const active = value === option.value;
        return (
          <Pressable
            key={option.value}
            onPress={() => {
              lightTap();
              onChange(option.value);
            }}
            android_ripple={{ color: 'rgba(0, 0, 0, 0.06)' }}
            style={({ pressed }) => (pressed ? { opacity: 0.72 } : undefined)}
            className={`min-h-[34px] justify-center rounded-full px-3.5 ${
              active ? 'bg-primary-tint' : 'bg-canvas'
            }`}
            accessibilityRole="button"
            accessibilityState={{ selected: active }}
          >
            <Text
              style={{ fontSize: 13, fontWeight: active ? '600' : '500' }}
              className={active ? 'text-primary' : 'text-secondary'}
            >
              {option.label}
            </Text>
          </Pressable>
        );
      })}
    </ScrollView>
  );
}
