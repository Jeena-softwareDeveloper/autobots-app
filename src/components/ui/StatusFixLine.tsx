import { AlertCircle } from 'lucide-react-native';
import React from 'react';
import { StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { lightTap } from '../../native/haptics';
import { useResponsiveScale } from '../../theme/responsive';
import { getStatusPalette } from '../../theme/statusTokens';
import { FONT_FAMILY } from '../../theme/typography';
import { useAppTheme } from '../../theme/useAppTheme';

export interface StatusFixLineProps {
  tone: 'attention' | 'disconnected';
  message: string;
  actionLabel: string;
  onPress: () => void;
  disabled?: boolean;
}

export function StatusFixLine({
  tone,
  message,
  actionLabel,
  onPress,
  disabled = false
}: StatusFixLineProps): React.JSX.Element {
  const { isDark } = useAppTheme();
  const { rf } = useResponsiveScale();
  const palette = getStatusPalette(tone, isDark);

  return (
    <View
      style={[
        styles.container,
        {
          backgroundColor: palette.bg,
          borderColor: palette.border
        }
      ]}
    >
      <View style={styles.leftRow}>
        <AlertCircle size={15} strokeWidth={2.1} color={palette.dotColor} />
        <Text
          style={[
            styles.message,
            {
              fontSize: rf(12.5),
              lineHeight: rf(17),
              color: palette.color
            }
          ]}
        >
          {message}
        </Text>
      </View>

      <TouchableOpacity
        activeOpacity={0.82}
        disabled={disabled}
        onPress={() => {
          lightTap();
          onPress();
        }}
        style={[
          styles.actionBtn,
          {
            backgroundColor: palette.dotColor,
            opacity: disabled ? 0.55 : 1
          }
        ]}
        accessibilityRole="button"
        accessibilityLabel={`${actionLabel}: ${message}`}
      >
        <Text style={[styles.actionText, { fontSize: rf(12.5) }]}>
          {actionLabel}
        </Text>
      </TouchableOpacity>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 10,
    borderRadius: 12,
    borderWidth: 1,
    paddingHorizontal: 12,
    paddingVertical: 8,
    marginTop: 8
  },
  leftRow: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8
  },
  message: {
    flex: 1,
    fontFamily: FONT_FAMILY.medium
  },
  actionBtn: {
    minHeight: 44,
    paddingHorizontal: 14,
    borderRadius: 10,
    alignItems: 'center',
    justifyContent: 'center',
    flexShrink: 0
  },
  actionText: {
    fontFamily: FONT_FAMILY.semibold,
    color: '#FFFFFF'
  }
});
