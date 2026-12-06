import React from 'react';
import { Pressable, Text, View } from 'react-native';
import { lightTap } from '../../native/haptics';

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

const VALUE_TONES: Record<StatTone, string> = {
  default: 'text-ink',
  primary: 'text-primary',
  success: 'text-success',
  warning: 'text-warning',
  danger: 'text-danger'
};

export function StatCard({
  label,
  value,
  subtitle,
  tone = 'default',
  icon,
  onPress,
  className = ''
}: StatCardProps): React.JSX.Element {
  const body = (
    <View className="rounded-xl border border-border bg-surface p-3.5">
      <View className="flex-row items-center justify-between gap-2">
        <Text numberOfLines={1} className="flex-1 text-xs text-muted">
          {label}
        </Text>
        {icon ? <View>{icon}</View> : null}
      </View>
      <Text
        style={{
          fontSize: 22,
          fontWeight: '700',
          letterSpacing: -0.5,
          fontVariant: ['tabular-nums']
        }}
        className={`mt-1.5 ${VALUE_TONES[tone]}`}
      >
        {value}
      </Text>
      {subtitle ? (
        <Text className="mt-0.5 text-xs text-muted">{subtitle}</Text>
      ) : null}
    </View>
  );

  if (!onPress) {
    return <View className={className}>{body}</View>;
  }

  return (
    <Pressable
      onPress={() => {
        lightTap();
        onPress();
      }}
      android_ripple={{ color: 'rgba(0, 0, 0, 0.06)' }}
      style={({ pressed }) => (pressed ? { opacity: 0.72 } : undefined)}
      className={className}
      accessibilityRole="button"
    >
      {body}
    </Pressable>
  );
}
