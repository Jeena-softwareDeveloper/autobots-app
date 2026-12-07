import { AlertTriangle, Crown, Link2, Menu } from 'lucide-react-native';
import React, { useEffect } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import Animated, {
  Easing,
  useAnimatedStyle,
  useSharedValue,
  withRepeat,
  withSequence,
  withTiming
} from 'react-native-reanimated';
import { lightTap } from '../../native/haptics';
import { useSidebarStore } from '../../store/sidebarStore';
import { useResponsiveScale } from '../../theme/responsive';
import { useAppTheme } from '../../theme/useAppTheme';

export interface JeenuChatHeaderProps {
  connectedAppsCount: number;
  isPaidUser: boolean;
  isPlanUrgent?: boolean;
  onPressWallet: () => void;
  onPressChannels: () => void;
  onPressActivities: () => void;
}

export function JeenuChatHeader({
  connectedAppsCount,
  isPaidUser,
  isPlanUrgent = false,
  onPressWallet,
  onPressChannels,
  onPressActivities
}: JeenuChatHeaderProps): React.JSX.Element {
  const openSidebar = useSidebarStore((s) => s.openSidebar);
  const { colors, isDark } = useAppTheme();
  const { rf } = useResponsiveScale();

  const pulseScale = useSharedValue(1);
  const pulseOpacity = useSharedValue(1);

  useEffect(() => {
    pulseScale.value = withRepeat(
      withSequence(
        withTiming(1.35, { duration: 850, easing: Easing.inOut(Easing.ease) }),
        withTiming(1, { duration: 850, easing: Easing.inOut(Easing.ease) })
      ),
      -1,
      false
    );
    pulseOpacity.value = withRepeat(
      withSequence(
        withTiming(0.45, { duration: 850, easing: Easing.inOut(Easing.ease) }),
        withTiming(1, { duration: 850, easing: Easing.inOut(Easing.ease) })
      ),
      -1,
      false
    );
  }, [pulseOpacity, pulseScale]);

  const pulseDotStyle = useAnimatedStyle(() => ({
    transform: [{ scale: pulseScale.value }],
    opacity: pulseOpacity.value
  }));

  const statusPillStyle = isPaidUser
    ? isDark
      ? styles.proPillDark
      : styles.proPillLight
    : isPlanUrgent
      ? isDark
        ? styles.urgentPillDark
        : styles.urgentPillLight
      : isDark
        ? styles.warningPillDark
        : styles.warningPillLight;

  const statusTextColor = isPaidUser
    ? isDark
      ? '#4ADE80'
      : '#15803D'
    : isPlanUrgent
      ? isDark
        ? '#FCA5A5'
        : '#B91C1C'
      : isDark
        ? '#FCD34D'
        : '#B45309';

  const statusIconColor = isPaidUser
    ? isDark
      ? '#4ADE80'
      : '#16A34A'
    : isPlanUrgent
      ? isDark
        ? '#F87171'
        : '#DC2626'
      : isDark
        ? '#FBBF24'
        : '#D97706';

  return (
    <View
      style={[
        styles.headerBar,
        {
          backgroundColor: colors.surface,
          borderBottomColor: colors.border
        }
      ]}
    >
      <View style={styles.leftGroup}>
        <Pressable
          onPress={() => {
            lightTap();
            openSidebar();
          }}
          android_ripple={{ color: 'rgba(0, 0, 0, 0.05)', borderless: true }}
          style={({ pressed }) => [styles.menuButton, pressed && styles.pressed]}
          accessibilityRole="button"
          accessibilityLabel="Open left drawer"
        >
          <Menu size={22} strokeWidth={2} color={colors.textPrimary} />
        </Pressable>

        <Pressable
          onPress={() => {
            lightTap();
            onPressWallet();
          }}
          android_ripple={{ color: 'rgba(0, 0, 0, 0.05)' }}
          style={({ pressed }) => [
            styles.walletPill,
            statusPillStyle,
            pressed && styles.pressed
          ]}
          accessibilityRole="button"
          accessibilityLabel={
            isPaidUser
              ? 'Pro subscription active'
              : 'Subscription payment required'
          }
        >
          {isPaidUser ? (
            <Crown size={14} strokeWidth={2.2} color={statusIconColor} />
          ) : (
            <AlertTriangle size={14} strokeWidth={2.2} color={statusIconColor} />
          )}
          <Text style={[styles.walletText, { color: statusTextColor, fontSize: rf(13) }]}>
            {isPaidUser ? 'Pro' : 'Pay Pro'}
          </Text>
        </Pressable>
      </View>

      <View style={styles.rightGroup}>
        <Pressable
          onPress={() => {
            lightTap();
            onPressChannels();
          }}
          android_ripple={{ color: 'rgba(0, 0, 0, 0.05)' }}
          style={({ pressed }) => [
            styles.channelsPill,
            {
              backgroundColor: colors.canvas,
              borderColor: colors.border
            },
            pressed && styles.pressed
          ]}
          accessibilityRole="button"
          accessibilityLabel="Connected apps"
        >
          <View
            style={[
              styles.statusDot,
              {
                backgroundColor:
                  connectedAppsCount >= 3
                    ? '#16A34A'
                    : connectedAppsCount > 0
                      ? '#2563EB'
                      : '#D97706'
              }
            ]}
          />
          <Link2 size={13} strokeWidth={2} color={colors.textSecondary} />
          <Text style={[styles.channelsText, { color: colors.textPrimary, fontSize: rf(12) }]}>
            {connectedAppsCount}/3
          </Text>
        </Pressable>

        <Pressable
          onPress={() => {
            lightTap();
            onPressActivities();
          }}
          android_ripple={{ color: 'rgba(0, 82, 204, 0.14)' }}
          style={({ pressed }) => [
            styles.activitiesPill,
            {
              backgroundColor: isDark ? '#1E3A8A' : '#EFF6FF',
              borderColor: isDark ? '#3B82F6' : '#BFDBFE'
            },
            pressed && styles.pressed
          ]}
          accessibilityRole="button"
          accessibilityLabel="Open Live Bot Activities"
        >
          <Animated.View style={[styles.livePulseDot, pulseDotStyle]} />
          <Text
            style={[
              styles.activitiesText,
              {
                fontSize: rf(12.5),
                color: isDark ? '#DBEAFE' : '#0052CC'
              }
            ]}
          >
            Activities
          </Text>
        </Pressable>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  headerBar: {
    height: 52,
    paddingHorizontal: 14,
    borderBottomWidth: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between'
  },
  leftGroup: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8
  },
  menuButton: {
    width: 40,
    height: 40,
    borderRadius: 20,
    alignItems: 'center',
    justifyContent: 'center'
  },
  walletPill: {
    minHeight: 36,
    borderRadius: 999,
    borderWidth: 1,
    paddingHorizontal: 12,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6
  },
  proPillLight: {
    backgroundColor: '#ECFDF5',
    borderColor: '#A7F3D0'
  },
  proPillDark: {
    backgroundColor: '#052E16',
    borderColor: '#166534'
  },
  warningPillLight: {
    backgroundColor: '#FFFBEB',
    borderColor: '#FDE68A'
  },
  warningPillDark: {
    backgroundColor: '#451A03',
    borderColor: '#B45309'
  },
  urgentPillLight: {
    backgroundColor: '#FEF2F2',
    borderColor: '#FECACA'
  },
  urgentPillDark: {
    backgroundColor: '#450A0A',
    borderColor: '#B91C1C'
  },
  walletText: {
    fontSize: 12.5,
    fontWeight: '700'
  },
  channelsPill: {
    minHeight: 36,
    borderRadius: 999,
    borderWidth: 1,
    paddingHorizontal: 10,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6
  },
  statusDot: {
    width: 8,
    height: 8,
    borderRadius: 4
  },
  channelsText: {
    fontSize: 11.5,
    fontWeight: '600',
    fontVariant: ['tabular-nums']
  },
  rightGroup: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6
  },
  activitiesPill: {
    minHeight: 36,
    borderRadius: 999,
    borderWidth: 1,
    paddingHorizontal: 11,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6
  },
  livePulseDot: {
    width: 7,
    height: 7,
    borderRadius: 3.5,
    backgroundColor: '#16A34A'
  },
  activitiesText: {
    fontWeight: '700'
  },
  pressed: {
    opacity: 0.76
  }
});
