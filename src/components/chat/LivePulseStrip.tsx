import React, { useEffect } from 'react';
import { StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import Animated, {
  Easing,
  useAnimatedStyle,
  useSharedValue,
  withRepeat,
  withSequence,
  withTiming
} from 'react-native-reanimated';
import { lightTap } from '../../native/haptics';
import { useResponsiveScale } from '../../theme/responsive';
import { FONT_FAMILY } from '../../theme/typography';
import { useAppTheme } from '../../theme/useAppTheme';

export interface LivePulseStripProps {
  activeLeadsCount: number;
  pendingDuesCount: number;
  activeChannelsCount: number;
  onPress: () => void;
}

export function LivePulseStrip({
  activeLeadsCount,
  pendingDuesCount,
  activeChannelsCount,
  onPress
}: LivePulseStripProps): React.JSX.Element {
  const { colors, isDark } = useAppTheme();
  const { rf } = useResponsiveScale();

  const pulseOpacity = useSharedValue(1);

  useEffect(() => {
    pulseOpacity.value = withRepeat(
      withSequence(
        withTiming(0.38, { duration: 900, easing: Easing.inOut(Easing.ease) }),
        withTiming(1, { duration: 900, easing: Easing.inOut(Easing.ease) })
      ),
      -1,
      false
    );
  }, [pulseOpacity]);

  const dotStyle = useAnimatedStyle(() => ({
    opacity: pulseOpacity.value
  }));

  const botStateLabel = activeChannelsCount > 0 ? 'Bots Active' : 'Bots Ready';
  const summaryText = `${activeLeadsCount} Leads · ${pendingDuesCount} Dues Pending · ${botStateLabel}`;

  return (
    <TouchableOpacity
      activeOpacity={0.82}
      onPress={() => {
        lightTap();
        onPress();
      }}
      style={[
        styles.strip,
        {
          backgroundColor: isDark ? '#172554' : '#EFF6FF',
          borderBottomColor: colors.border
        }
      ]}
      accessibilityRole="button"
      accessibilityLabel="View Live Bot Activities"
    >
      <View style={styles.leftRow}>
        <Animated.View style={[styles.pulseDot, dotStyle]} />
        <Text
          numberOfLines={1}
          style={[
            styles.summaryText,
            {
              fontSize: rf(12),
              color: isDark ? '#DBEAFE' : '#1E3A8A'
            }
          ]}
        >
          {summaryText}
        </Text>
      </View>

      <Text
        style={[
          styles.liveLinkText,
          {
            fontSize: rf(12),
            color: isDark ? '#93C5FD' : '#0052CC'
          }
        ]}
      >
        Live →
      </Text>
    </TouchableOpacity>
  );
}

const styles = StyleSheet.create({
  strip: {
    width: '100%',
    height: 38,
    paddingHorizontal: 16,
    borderBottomWidth: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 10
  },
  leftRow: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8
  },
  pulseDot: {
    width: 7,
    height: 7,
    borderRadius: 3.5,
    backgroundColor: '#16A34A',
    flexShrink: 0
  },
  summaryText: {
    flex: 1,
    fontFamily: FONT_FAMILY.semibold,
    fontVariant: ['tabular-nums']
  },
  liveLinkText: {
    flexShrink: 0,
    fontFamily: FONT_FAMILY.bold
  }
});
