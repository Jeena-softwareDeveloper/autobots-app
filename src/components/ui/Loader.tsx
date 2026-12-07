import React from 'react';
import { ActivityIndicator, StyleSheet, Text, View } from 'react-native';
import { useResponsiveScale } from '../../theme/responsive';
import { FONT_FAMILY } from '../../theme/typography';
import { useAppTheme } from '../../theme/useAppTheme';

export interface LoaderProps {
  label?: string;
  fullScreen?: boolean;
}

export function Loader({ label, fullScreen = false }: LoaderProps): React.JSX.Element {
  const { colors } = useAppTheme();
  const { rf } = useResponsiveScale();

  return (
    <View
      style={[
        fullScreen ? styles.full : styles.inline,
        fullScreen ? { backgroundColor: colors.canvas } : undefined
      ]}
    >
      <ActivityIndicator size="large" color="#0052CC" />
      {label ? (
        <Text
          style={[
            styles.label,
            { fontSize: rf(14), color: colors.textSecondary }
          ]}
        >
          {label}
        </Text>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  full: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 24
  },
  inline: {
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 32
  },
  label: {
    marginTop: 12,
    fontFamily: FONT_FAMILY.medium
  }
});
