import React from 'react';
import { Text, View } from 'react-native';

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

const TONE_CLASSES: Record<BadgeTone, { container: string; text: string }> = {
  neutral: {
    container: 'bg-slate-100 border-slate-200',
    text: 'text-secondary'
  },
  primary: {
    container: 'bg-jeenu-mint border-jeenu-primary/25',
    text: 'text-jeenu-deep'
  },
  info: {
    container: 'bg-blue-50 border-blue-200',
    text: 'text-jeenu-tick'
  },
  success: {
    container: 'bg-emerald-50 border-emerald-200',
    text: 'text-success'
  },
  warning: {
    container: 'bg-orange-50 border-orange-200',
    text: 'text-jeenu-hot'
  },
  danger: {
    container: 'bg-red-50 border-red-200',
    text: 'text-danger'
  }
};

export function Badge({
  label,
  tone = 'neutral',
  className = ''
}: BadgeProps): React.JSX.Element {
  const styles = TONE_CLASSES[tone];
  return (
    <View
      className={`self-start rounded-full border px-2.5 py-1 ${styles.container} ${className}`}
    >
      <Text className={`font-sans-semibold text-xs ${styles.text}`}>{label}</Text>
    </View>
  );
}
