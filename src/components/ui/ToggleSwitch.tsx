import React from 'react';
import { StyleSheet, Switch, Text, TouchableOpacity, View } from 'react-native';
import { lightTap } from '../../native/haptics';
import { useResponsiveScale } from '../../theme/responsive';
import { FONT_FAMILY } from '../../theme/typography';
import { useAppTheme } from '../../theme/useAppTheme';

export interface ToggleSwitchProps {
  value: boolean;
  onValueChange: (nextValue: boolean) => void;
  label?: string;
  description?: string;
  disabled?: boolean;
}

export function ToggleSwitch({
  value,
  onValueChange,
  label,
  description,
  disabled = false
}: ToggleSwitchProps): React.JSX.Element {
  const { colors, isDark } = useAppTheme();
  const { rf } = useResponsiveScale();
  const trackOff = isDark ? '#3F3F46' : '#CBD5E1';

  const handleToggle = (next: boolean): void => {
    if (disabled) {
      return;
    }
    lightTap();
    onValueChange(next);
  };

  if (!label) {
    return (
      <View style={styles.switchOnly}>
        <Switch
          value={value}
          onValueChange={handleToggle}
          disabled={disabled}
          trackColor={{ false: trackOff, true: '#0052CC' }}
          thumbColor="#FFFFFF"
        />
      </View>
    );
  }

  return (
    <TouchableOpacity
      activeOpacity={0.78}
      disabled={disabled}
      onPress={() => handleToggle(!value)}
      style={styles.row}
      accessibilityRole="switch"
      accessibilityState={{ checked: value, disabled }}
    >
      <View style={styles.textWrap}>
        <Text
          numberOfLines={1}
          style={[styles.label, { fontSize: rf(15), color: colors.textPrimary }]}
        >
          {label}
        </Text>
        {description ? (
          <Text
            numberOfLines={1}
            style={[styles.description, { fontSize: rf(12.5) }]}
          >
            {description}
          </Text>
        ) : null}
      </View>
      <View style={styles.switchWrap}>
        <Switch
          value={value}
          onValueChange={handleToggle}
          disabled={disabled}
          trackColor={{ false: trackOff, true: '#0052CC' }}
          thumbColor="#FFFFFF"
        />
      </View>
    </TouchableOpacity>
  );
}

const styles = StyleSheet.create({
  switchOnly: {
    minHeight: 44,
    justifyContent: 'center'
  },
  row: {
    minHeight: 56,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: 12,
    paddingHorizontal: 14,
    gap: 12
  },
  textWrap: {
    flex: 1,
    justifyContent: 'center'
  },
  label: {
    fontFamily: FONT_FAMILY.semibold
  },
  description: {
    marginTop: 2,
    fontFamily: FONT_FAMILY.regular,
    color: '#64748B'
  },
  switchWrap: {
    flexShrink: 0
  }
});
