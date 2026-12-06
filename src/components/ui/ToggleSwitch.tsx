import React from 'react';
import { Switch, Text, TouchableOpacity, View } from 'react-native';
import { COLORS } from '../../config/theme';
import { lightTap } from '../../native/haptics';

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
  const handleToggle = (next: boolean): void => {
    if (disabled) {
      return;
    }
    lightTap();
    onValueChange(next);
  };

  if (!label) {
    return (
      <View className="min-h-[48px] justify-center">
        <Switch
          value={value}
          onValueChange={handleToggle}
          disabled={disabled}
          trackColor={{ false: '#CFD5D9', true: COLORS.primary }}
          thumbColor="#FFFFFF"
        />
      </View>
    );
  }

  return (
    <TouchableOpacity
      activeOpacity={0.8}
      disabled={disabled}
      onPress={() => handleToggle(!value)}
      className="min-h-[48px] flex-row items-center justify-between py-2"
      accessibilityRole="switch"
      accessibilityState={{ checked: value, disabled }}
    >
      <View className="flex-1 pr-3">
        <Text className="font-sans-medium text-sm text-ink">{label}</Text>
        {description ? (
          <Text className="mt-0.5 font-sans text-xs text-secondary">{description}</Text>
        ) : null}
      </View>
      <Switch
        value={value}
        onValueChange={handleToggle}
        disabled={disabled}
        trackColor={{ false: '#CFD5D9', true: COLORS.primary }}
        thumbColor="#FFFFFF"
      />
    </TouchableOpacity>
  );
}
