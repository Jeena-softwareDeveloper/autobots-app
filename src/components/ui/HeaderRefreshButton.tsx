import { RefreshCw } from 'lucide-react-native';
import React, { useEffect } from 'react';
import { StyleSheet, TouchableOpacity } from 'react-native';
import Animated, {
  cancelAnimation,
  Easing,
  useAnimatedStyle,
  useSharedValue,
  withRepeat,
  withTiming
} from 'react-native-reanimated';
import { lightTap } from '../../native/haptics';
import { useAppTheme } from '../../theme/useAppTheme';

export interface HeaderRefreshButtonProps {
  isRefreshing: boolean;
  onPress: () => void;
  accessibilityLabel?: string;
}

export function HeaderRefreshButton({
  isRefreshing,
  onPress,
  accessibilityLabel = 'Refresh data'
}: HeaderRefreshButtonProps): React.JSX.Element {
  const { colors, isDark } = useAppTheme();
  const rotation = useSharedValue(0);

  useEffect(() => {
    if (isRefreshing) {
      rotation.value = 0;
      rotation.value = withRepeat(
        withTiming(360, { duration: 750, easing: Easing.linear }),
        -1,
        false
      );
    } else {
      cancelAnimation(rotation);
      rotation.value = withTiming(0, { duration: 150 });
    }
    return () => {
      cancelAnimation(rotation);
    };
  }, [isRefreshing, rotation]);

  const iconAnimatedStyle = useAnimatedStyle(() => ({
    transform: [{ rotate: `${rotation.value}deg` }]
  }));

  return (
    <TouchableOpacity
      activeOpacity={0.74}
      disabled={isRefreshing}
      hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
      onPress={() => {
        lightTap();
        onPress();
      }}
      style={[
        styles.button,
        {
          backgroundColor: isDark ? '#18181B' : '#F8FAFC',
          borderColor: colors.border
        }
      ]}
      accessibilityRole="button"
      accessibilityLabel={accessibilityLabel}
      accessibilityState={{ busy: isRefreshing, disabled: isRefreshing }}
    >
      <Animated.View style={iconAnimatedStyle}>
        <RefreshCw
          size={16}
          strokeWidth={2.1}
          color={isRefreshing ? '#0052CC' : colors.textSecondary}
        />
      </Animated.View>
    </TouchableOpacity>
  );
}

const styles = StyleSheet.create({
  button: {
    width: 36,
    height: 36,
    borderRadius: 18,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
    flexShrink: 0
  }
});
