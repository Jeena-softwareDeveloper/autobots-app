import React from 'react';
import { ActivityIndicator, Text, View } from 'react-native';
import { COLORS } from '../../config/theme';

export interface LoaderProps {
  label?: string;
  fullScreen?: boolean;
}

export function Loader({ label, fullScreen = false }: LoaderProps): React.JSX.Element {
  return (
    <View
      className={
        fullScreen
          ? 'flex-1 items-center justify-center bg-canvas px-6'
          : 'items-center justify-center py-8'
      }
    >
      <ActivityIndicator size="large" color={COLORS.primary} />
      {label ? (
        <Text className="mt-3 font-sans-medium text-sm text-secondary">{label}</Text>
      ) : null}
    </View>
  );
}
