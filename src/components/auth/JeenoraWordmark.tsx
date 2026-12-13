import React from 'react';
import { Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useAppTheme } from '../../theme/useAppTheme';

export interface JeenoraWordmarkProps {
  rightElement?: React.ReactNode;
}

export function JeenoraWordmark({
  rightElement
}: JeenoraWordmarkProps): React.JSX.Element {
  const insets = useSafeAreaInsets();
  const { colors } = useAppTheme();

  return (
    <View
      style={{
        paddingTop: insets.top + 8,
        paddingBottom: 10,
        paddingHorizontal: 20
      }}
      className="flex-row items-center justify-between"
    >
      <View className="flex-row items-baseline">
        <Text style={{ fontSize: 22, fontWeight: '800', letterSpacing: 1.2, color: '#0066FF' }}>
          JEEN
        </Text>
        <Text style={{ fontSize: 22, fontWeight: '800', letterSpacing: 1.2, color: '#16A34A' }}>
          O
        </Text>
        <Text style={{ fontSize: 22, fontWeight: '800', letterSpacing: 1.2, color: '#F97316' }}>
          RA
        </Text>
        <Text
          style={{
            fontSize: 13,
            fontWeight: '700',
            letterSpacing: 0.6,
            color: colors.textSecondary,
            marginLeft: 6
          }}
        >
          AI
        </Text>
      </View>

      {rightElement ?? <View style={{ width: 24 }} />}
    </View>
  );
}
