import React from 'react';
import {
  ActivityIndicator,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
  type StyleProp,
  type TouchableOpacityProps,
  type ViewStyle
} from 'react-native';
import { lightTap } from '../../native/haptics';
import { useResponsiveScale } from '../../theme/responsive';
import { FONT_FAMILY } from '../../theme/typography';
import { useAppTheme } from '../../theme/useAppTheme';

export interface ButtonProps extends Omit<TouchableOpacityProps, 'children' | 'style'> {
  label: string;
  variant?: 'primary' | 'secondary' | 'outline' | 'danger' | 'ghost';
  size?: 'md' | 'lg';
  loading?: boolean;
  leftIcon?: React.ReactNode;
  fullWidth?: boolean;
  className?: string;
  style?: StyleProp<ViewStyle>;
}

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
  style,
  ...rest
}: ButtonProps): React.JSX.Element {
  const { colors, isDark } = useAppTheme();
  const { rf } = useResponsiveScale();
  const isDisabled = disabled || loading;

  const variantStyle: ViewStyle =
    variant === 'primary'
      ? { backgroundColor: '#2563EB', borderColor: '#2563EB' }
      : variant === 'secondary'
        ? {
            backgroundColor: isDark ? '#1E293B' : '#EFF6FF',
            borderColor: isDark ? '#334155' : '#DBEAFE'
          }
        : variant === 'danger'
          ? {
              backgroundColor: isDark ? '#2D1215' : '#FEF2F2',
              borderColor: isDark ? '#7F1D1D' : '#FECACA'
            }
          : variant === 'ghost'
            ? { backgroundColor: 'transparent', borderColor: 'transparent' }
            : {
                backgroundColor: colors.surface,
                borderColor: isDark ? '#27272A' : '#E2E8F0'
              };

  const textColor =
    variant === 'primary'
      ? '#FFFFFF'
      : variant === 'secondary' || variant === 'ghost'
        ? isDark
          ? '#93C5FD'
          : '#0052CC'
        : variant === 'danger'
          ? isDark
            ? '#F87171'
            : '#DC2626'
          : colors.textPrimary;

  return (
    <TouchableOpacity
      activeOpacity={0.8}
      disabled={isDisabled}
      style={[
        styles.base,
        size === 'lg' ? styles.sizeLg : styles.sizeMd,
        fullWidth ? styles.fullWidth : undefined,
        variantStyle,
        isDisabled ? styles.disabled : undefined,
        style
      ]}
      onPress={(event) => {
        lightTap();
        onPress?.(event);
      }}
      className={className}
      accessibilityRole="button"
      accessibilityState={{ disabled: isDisabled, busy: loading }}
      {...rest}
    >
      {loading ? (
        <ActivityIndicator size="small" color={textColor} style={styles.iconGap} />
      ) : leftIcon ? (
        <View style={styles.iconGap}>{leftIcon}</View>
      ) : null}
      <Text style={[styles.label, { fontSize: rf(14.5), color: textColor }]}>
        {label}
      </Text>
    </TouchableOpacity>
  );
}

const styles = StyleSheet.create({
  base: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: 999,
    borderWidth: 1
  },
  sizeMd: {
    minHeight: 46,
    paddingHorizontal: 18
  },
  sizeLg: {
    minHeight: 50,
    paddingHorizontal: 22
  },
  fullWidth: {
    width: '100%'
  },
  disabled: {
    opacity: 0.52
  },
  iconGap: {
    marginRight: 8
  },
  label: {
    fontFamily: FONT_FAMILY.semibold
  }
});
