import React from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { BOT_BRAND } from '../../config/brand';
import { COLORS } from '../../config/theme';
import { ToggleSwitch } from '../ui/ToggleSwitch';

export interface AiControlBarProps {
  aiAutoReply: boolean;
  disabled?: boolean;
  onToggle: (nextValue: boolean) => void;
}

export function AiControlBar({
  aiAutoReply,
  disabled = false,
  onToggle
}: AiControlBarProps): React.JSX.Element {
  return (
    <View
      style={{
        height: 40,
        backgroundColor: '#F7F8FA',
        borderBottomWidth: StyleSheet.hairlineWidth,
        borderBottomColor: COLORS.border
      }}
      className="flex-row items-center justify-between px-4"
    >
      <Text style={{ fontSize: 13, fontWeight: '500' }} className="text-secondary">
        {BOT_BRAND.name} auto-reply
      </Text>
      <ToggleSwitch
        value={aiAutoReply}
        onValueChange={onToggle}
        disabled={disabled}
      />
    </View>
  );
}
