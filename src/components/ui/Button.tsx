import React from 'react';
import {
  ActivityIndicator,
  Pressable,
  Text,
  View,
  type PressableProps
} from 'react-native';
import { COLORS } from '../../config/theme';
import { lightTap } from '../../native/haptics';

export interface ButtonProps extends Omit<PressableProps, 'children'> {
  label: string;
  variant?: 'primary' | 'secondary' | 'outline' | 'danger' | 'ghost';
  size?: 'md' | 'lg';
  loading?: boolean;
  leftIcon?: React.ReactNode;
  fullWidth?: boolean;
  className?: string;
}

const CONTAINER_VARIANTS: Record<NonNullable<ButtonProps['variant']>, string> = {
  primary: 'bg-primary border border-primary',
  secondary: 'bg-primary-soft border border-primary/20',
  outline: 'bg-surface border border-border',
  danger: 'bg-danger border border-danger',
  ghost: 'bg-transparent border border-transparent'
};

const TEXT_VARIANTS: Record<NonNullable<ButtonProps['variant']>, string> = {
  primary: 'text-white',
  secondary: 'text-primary',
  outline: 'text-ink',
  danger: 'text-white',
  ghost: 'text-primary'
};

export function Button({
  label,
  variant = 'primary',
  size = 'md',
  loading = false,
  disabled = false,
  leftIcon,
  fullWidth = false,
  onPress,
  className = '',
  ...rest
}: ButtonProps): React.JSX.Element {
  const isDisabled = disabled || loading;
  const heightClass = size === 'lg' ? 'min-h-[50px] px-5' : 'min-h-[48px] px-4';
  const widthClass = fullWidth ? 'w-full' : '';
  const opacityClass = isDisabled ? 'opacity-50' : '';

  const spinnerColor =
    variant === 'primary' || variant === 'danger' ? '#FFFFFF' : COLORS.primary;

  return (
    <Pressable
      disabled={isDisabled}
      android_ripple={{ color: 'rgba(0, 0, 0, 0.06)' }}
      style={({ pressed }) => (!isDisabled && pressed ? { opacity: 0.72 } : undefined)}
      onPress={(event) => {
        lightTap();
        onPress?.(event);
      }}
      className={`flex-row items-center justify-center rounded-xl ${heightClass} ${widthClass} ${CONTAINER_VARIANTS[variant]} ${opacityClass} ${className}`}
      accessibilityRole="button"
      accessibilityState={{ disabled: isDisabled, busy: loading }}
      {...rest}
    >
      {loading ? (
        <ActivityIndicator size="small" color={spinnerColor} className="mr-2" />
      ) : leftIcon ? (
        <View className="mr-2">{leftIcon}</View>
      ) : null}
      <Text
        style={{ fontWeight: '600' }}
        className={`text-sm ${TEXT_VARIANTS[variant]}`}
      >
        {label}
      </Text>
    </Pressable>
  );
}
