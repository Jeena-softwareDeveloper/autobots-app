import React, { useEffect, useState } from 'react';
import { Keyboard, Platform, StyleSheet, View, type ViewProps } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useAppTheme } from '../../theme/useAppTheme';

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
  const { colors, isDark } = useAppTheme();
  const [keyboardVisible, setKeyboardVisible] = useState(false);

  useEffect(() => {
    const showEvent = Platform.OS === 'ios' ? 'keyboardWillShow' : 'keyboardDidShow';
    const hideEvent = Platform.OS === 'ios' ? 'keyboardWillHide' : 'keyboardDidHide';
    const showSub = Keyboard.addListener(showEvent, () => setKeyboardVisible(true));
    const hideSub = Keyboard.addListener(hideEvent, () => setKeyboardVisible(false));
    return () => {
      showSub.remove();
      hideSub.remove();
    };
  }, []);

  const paddingBottom = keyboardVisible ? 10 : Math.max(insets.bottom, 16);

  return (
    <View
      style={[
        styles.container,
        {
          paddingBottom,
          backgroundColor: colors.surface,
          borderTopColor: isDark ? '#27272A' : '#E2E8F0'
        },
        style
      ]}
      className={className}
      {...rest}
    >
      {children}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    borderTopWidth: 1,
    paddingHorizontal: 16,
    paddingTop: 12
  }
});
