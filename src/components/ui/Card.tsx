import React from 'react';
import { StyleSheet, TouchableOpacity, View, type ViewProps } from 'react-native';
import { lightTap } from '../../native/haptics';
import { useAppTheme } from '../../theme/useAppTheme';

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
  style,
  ...rest
}: CardProps): React.JSX.Element {
  const { colors, isDark } = useAppTheme();
  const cardStyle = [
    styles.cardBase,
    padded ? styles.cardPadded : undefined,
    {
      backgroundColor: colors.surface,
      borderColor: isDark ? '#27272A' : '#E2E8F0'
    },
    style
  ];

  if (onPress) {
    return (
      <TouchableOpacity
        activeOpacity={0.76}
        onPress={() => {
          lightTap();
          onPress();
        }}
        style={cardStyle}
        className={className}
        accessibilityRole="button"
      >
        {children}
      </TouchableOpacity>
    );
  }

  return (
    <View style={cardStyle} className={className} {...rest}>
      {children}
    </View>
  );
}

const styles = StyleSheet.create({
  cardBase: {
    borderRadius: 16,
    borderWidth: 1,
    overflow: 'hidden'
  },
  cardPadded: {
    padding: 16
  }
});
