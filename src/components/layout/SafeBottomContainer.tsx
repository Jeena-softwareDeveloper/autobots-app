import React from 'react';
import { View, type ViewProps } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

export interface SafeBottomContainerProps extends ViewProps {
  children: React.ReactNode;
  className?: string;
}

export function SafeBottomContainer({
  children,
  className = '',
  style,
  ...rest
}: SafeBottomContainerProps): React.JSX.Element {
  const insets = useSafeAreaInsets();
  const paddingBottom = Math.max(insets.bottom, 16);

  return (
    <View
      style={[{ paddingBottom }, style]}
      className={`border-t border-border bg-surface px-4 pt-3 ${className}`}
      {...rest}
    >
      {children}
    </View>
  );
}
