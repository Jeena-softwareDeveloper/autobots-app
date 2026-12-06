import React from 'react';
import { Pressable, View, type ViewProps } from 'react-native';

export interface CardProps extends ViewProps {
  children: React.ReactNode;
  onPress?: () => void;
  padded?: boolean;
  className?: string;
}

export function Card({
  children,
  onPress,
  padded = true,
  className = '',
  ...rest
}: CardProps): React.JSX.Element {
  const paddingClass = padded ? 'p-4' : '';
  const baseClass = `rounded-xl border border-border bg-surface ${paddingClass} ${className}`;

  if (onPress) {
    return (
      <Pressable
        onPress={onPress}
        android_ripple={{ color: 'rgba(0, 0, 0, 0.06)' }}
        style={({ pressed }) => (pressed ? { opacity: 0.72 } : undefined)}
        className={baseClass}
        accessibilityRole="button"
      >
        {children}
      </Pressable>
    );
  }

  return (
    <View className={baseClass} {...rest}>
      {children}
    </View>
  );
}
