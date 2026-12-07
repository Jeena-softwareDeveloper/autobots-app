import {
  ArrowLeftRight,
  Bot,
  Camera,
  ChevronRight,
  IndianRupee,
  Infinity as InfinityIcon,
  MessageCircle
} from 'lucide-react-native';
import React, { useEffect, useState } from 'react';
import { StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import Animated, {
  Easing,
  interpolate,
  useAnimatedStyle,
  useSharedValue,
  withRepeat,
  withTiming
} from 'react-native-reanimated';
import Svg, { Line } from 'react-native-svg';
import { lightTap } from '../../native/haptics';
import { useResponsiveScale } from '../../theme/responsive';
import {
  getStatusPalette,
  mapBotRuntimeToUnifiedStatus
} from '../../theme/statusTokens';
import { FONT_FAMILY } from '../../theme/typography';
import { useAppTheme } from '../../theme/useAppTheme';
import type {
  BotFlowChannelKey,
  BotFlowRowKey,
  LiveBotFlowItem
} from '../../types/activities.types';
import { formatPaiseToInr } from '../../utils/currency';
import { JeenuAvatar } from '../ui/JeenuAvatar';

export interface LiveBotFlowCardProps {
  flows: LiveBotFlowItem[];
  latencyMs: number;
  selectedRowKey?: BotFlowRowKey;
  onSelectRow?: (row: LiveBotFlowItem) => void;
  onPressStatusBar?: () => void;
}

const BADGE_WIDTH = 22;

function getChannelBadgePalette(channelKey: BotFlowChannelKey, isDark: boolean) {
  switch (channelKey) {
    case 'meta_ads':
      return {
        bg: isDark ? '#1E3A8A' : '#EFF6FF',
        iconColor: isDark ? '#93C5FD' : '#2563EB',
        botTileBg: isDark ? '#172554' : '#EFF6FF'
      };
    case 'whatsapp':
      return {
        bg: isDark ? '#052E16' : '#ECFDF5',
        iconColor: isDark ? '#4ADE80' : '#16A34A',
        botTileBg: isDark ? '#052E16' : '#ECFDF5'
      };
    case 'instagram':
      return {
        bg: isDark ? '#1E3A8A' : '#EFF6FF',
        iconColor: isDark ? '#60A5FA' : '#2563EB',
        botTileBg: isDark ? '#1E1B4B' : '#EEF2FF'
      };
    case 'upi':
      return {
        bg: isDark ? '#431407' : '#FFF7ED',
        iconColor: isDark ? '#FB923C' : '#EA580C',
        botTileBg: isDark ? '#431407' : '#FFF7ED'
      };
  }
}

function renderIntegrationIcon(channelKey: BotFlowChannelKey, color: string): React.JSX.Element {
  switch (channelKey) {
    case 'meta_ads':
      return <InfinityIcon size={14} strokeWidth={2.2} color={color} />;
    case 'whatsapp':
      return <MessageCircle size={14} strokeWidth={2.1} color={color} />;
    case 'instagram':
      return <Camera size={14} strokeWidth={2.1} color={color} />;
    case 'upi':
      return <IndianRupee size={14} strokeWidth={2.2} color={color} />;
  }
}

function formatFlowTaskName(taskName: string): string {
  if (taskName === 'Dues Follow-Up') {
    return 'Dues Sync';
  }
  return taskName;
}

function getRowRuntimeState(row: LiveBotFlowItem, isDark: boolean): {
  active: boolean;
  unifiedStatus: 'active' | 'attention' | 'disconnected';
  wireColor: string;
  statusColor: string;
  statusText: string;
} {
  if (!row.connected) {
    const palette = getStatusPalette(
      mapBotRuntimeToUnifiedStatus('OFFLINE'),
      isDark
    );
    return {
      active: false,
      unifiedStatus: 'disconnected',
      wireColor: palette.dotColor,
      statusColor: palette.color,
      statusText: palette.label
    };
  }
  if (!row.enabled) {
    const palette = getStatusPalette(
      mapBotRuntimeToUnifiedStatus('PAUSED'),
      isDark
    );
    return {
      active: false,
      unifiedStatus: 'attention',
      wireColor: palette.dotColor,
      statusColor: palette.color,
      statusText: palette.label
    };
  }
  const displayMetric =
    row.metricKind === 'paise'
      ? formatPaiseToInr(row.metricPaise ?? '0')
      : row.metricValue;
  return {
    active: true,
    unifiedStatus: 'active',
    wireColor: row.wireColor,
    statusColor: row.wireColor,
    statusText: displayMetric
  };
}

function AnimatedBotTrack({
  wireColor,
  active,
  delayMs
}: {
  wireColor: string;
  active: boolean;
  delayMs: number;
}): React.JSX.Element {
  const [trackWidth, setTrackWidth] = useState(56);
  const progress = useSharedValue(0);

  useEffect(() => {
    progress.value = 0;
    const timer = setTimeout(() => {
      progress.value = withRepeat(
        withTiming(1, {
          duration: active ? 1850 : 2800,
          easing: Easing.inOut(Easing.ease)
        }),
        -1,
        false
      );
    }, delayMs);

    return () => {
      clearTimeout(timer);
    };
  }, [active, delayMs, progress]);

  const travelDistance = Math.max(trackWidth - BADGE_WIDTH, 16);

  const badgeAnimatedStyle = useAnimatedStyle(() => {
    const translateX = interpolate(progress.value, [0, 1], [0, travelDistance]);
    const opacity = interpolate(
      progress.value,
      [0, 0.12, 0.88, 1],
      [0.45, 1, 1, 0.45]
    );
    return {
      transform: [{ translateX }],
      opacity: active ? opacity : opacity * 0.72
    };
  }, [active, travelDistance]);

  return (
    <View
      onLayout={(event) => {
        const nextWidth = Math.round(event.nativeEvent.layout.width);
        if (nextWidth > 0 && nextWidth !== trackWidth) {
          setTrackWidth(nextWidth);
        }
      }}
      style={styles.trackContainer}
    >
      <Svg height={16} width="100%" viewBox="0 0 100 16" preserveAspectRatio="none">
        <Line
          x1="2"
          y1="8"
          x2="98"
          y2="8"
          stroke={wireColor}
          strokeOpacity={active ? 0.85 : 0.45}
          strokeWidth={2}
          strokeDasharray="5 4"
        />
      </Svg>

      <Animated.View
        style={[
          styles.glidingPill,
          { backgroundColor: wireColor },
          badgeAnimatedStyle
        ]}
      >
        <Bot size={11} strokeWidth={2.4} color="#FFFFFF" />
      </Animated.View>
    </View>
  );
}

export function LiveBotFlowCard({
  flows,
  latencyMs,
  selectedRowKey,
  onSelectRow,
  onPressStatusBar
}: LiveBotFlowCardProps): React.JSX.Element {
  const { colors, isDark } = useAppTheme();
  const { rf } = useResponsiveScale();

  const connectedCount = flows.filter((item) => item.connected).length;
  const fallbackFocusKey =
    flows.find((item) => item.connected)?.key ?? flows[0]?.key;
  const effectiveFocusKey = selectedRowKey ?? fallbackFocusKey;

  return (
    <View>
      <View style={styles.sectionHeaderRow}>
        <Text
          style={[
            styles.sectionTitle,
            { fontSize: rf(17), color: colors.textPrimary }
          ]}
        >
          Live Bot Show
        </Text>
        <Text
          style={[
            styles.sectionSubtitle,
            { fontSize: rf(12), color: colors.textSecondary }
          ]}
        >
          Jeenu AI ↔ Connected Apps
        </Text>
      </View>

      <View
        style={[
          styles.outerCard,
          {
            backgroundColor: colors.surface,
            borderColor: colors.border
          }
        ]}
      >
        {flows.map((row, index) => {
          const isFocused = row.key === effectiveFocusKey;
          const palette = getChannelBadgePalette(row.channelKey, isDark);
          const runtime = getRowRuntimeState(row, isDark);

          return (
            <View key={row.key}>
              <TouchableOpacity
                activeOpacity={0.78}
                onPress={() => {
                  lightTap();
                  onSelectRow?.(row);
                }}
                style={[
                  styles.flowRowCard,
                  {
                    backgroundColor: isDark ? colors.elevated : '#FFFFFF',
                    borderColor: !row.connected
                      ? isDark
                        ? '#7F1D1D'
                        : '#FECACA'
                      : isFocused
                        ? '#0052CC'
                        : colors.border,
                    borderWidth: isFocused && row.connected ? 1.5 : 1
                  }
                ]}
                accessibilityRole="button"
                accessibilityLabel={`${row.botName} ${row.taskName} to ${row.integrationLabel}`}
              >
                <View style={styles.leftColumn}>
                  <View
                    style={[
                      styles.botSquareTile,
                      { backgroundColor: palette.botTileBg }
                    ]}
                  >
                    <JeenuAvatar size="sm" isActive={runtime.active} />
                  </View>
                  <View style={styles.leftTextCol}>
                    <Text
                      numberOfLines={1}
                      style={[
                        styles.botLabel,
                        { fontSize: rf(12.5), color: colors.textPrimary }
                      ]}
                    >
                      {row.botName}
                    </Text>
                    <Text
                      numberOfLines={1}
                      style={[
                        styles.taskLabel,
                        { fontSize: rf(11), color: colors.textMuted }
                      ]}
                    >
                      {formatFlowTaskName(row.taskName)}
                    </Text>
                  </View>
                </View>

                <AnimatedBotTrack
                  wireColor={runtime.wireColor}
                  active={runtime.active}
                  delayMs={index * 240}
                />

                <View style={styles.rightColumn}>
                  <View style={styles.rightTextCol}>
                    <Text
                      numberOfLines={1}
                      style={[
                        styles.integrationName,
                        { fontSize: rf(12), color: colors.textPrimary }
                      ]}
                    >
                      {row.integrationLabel}
                    </Text>
                    <Text
                      numberOfLines={1}
                      style={[
                        styles.metricText,
                        {
                          fontSize: rf(11.5),
                          color: runtime.statusColor
                        }
                      ]}
                    >
                      {runtime.statusText}
                    </Text>
                  </View>
                  <View
                    style={[
                      styles.integrationBadge,
                      {
                        backgroundColor: !row.connected
                          ? isDark
                            ? '#2D1215'
                            : '#FEF2F2'
                          : palette.bg,
                        borderColor: !row.connected
                          ? isDark
                            ? '#7F1D1D'
                            : '#FECACA'
                          : colors.border
                      }
                    ]}
                  >
                    {renderIntegrationIcon(
                      row.channelKey,
                      !row.connected ? runtime.statusColor : palette.iconColor
                    )}
                  </View>
                  <ChevronRight
                    size={14}
                    strokeWidth={2}
                    color={colors.textMuted}
                  />
                </View>
              </TouchableOpacity>
            </View>
          );
        })}

        <TouchableOpacity
          activeOpacity={0.82}
          onPress={() => {
            lightTap();
            onPressStatusBar?.();
          }}
          style={[
            styles.bottomStrip,
            {
              backgroundColor: isDark ? colors.elevated : '#F8FAFC',
              borderColor: colors.border
            }
          ]}
          accessibilityRole="button"
        >
          <View style={styles.stripLeft}>
            <ArrowLeftRight
              size={14}
              strokeWidth={2.1}
              color={connectedCount > 0 ? '#16A34A' : colors.textSecondary}
            />
            <Text
              numberOfLines={1}
              style={[
                styles.stripText,
                { fontSize: rf(12), color: colors.textSecondary }
              ]}
            >
              {connectedCount > 0
                ? `Jeenu AI synced ${connectedCount} active channel${connectedCount > 1 ? 's' : ''}`
                : 'Connect Meta, WhatsApp, or UPI to sync live'}
            </Text>
          </View>

          <View
            style={[
              styles.latencyBadge,
              {
                backgroundColor: isDark ? '#052E16' : '#ECFDF5',
                borderColor: isDark ? '#166534' : '#BBF7D0'
              }
            ]}
          >
            <Text
              style={[
                styles.latencyText,
                {
                  fontSize: rf(11),
                  color: isDark ? '#4ADE80' : '#15803D'
                }
              ]}
            >
              {latencyMs}ms
            </Text>
          </View>
        </TouchableOpacity>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  sectionHeaderRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 10,
    paddingHorizontal: 2
  },
  sectionTitle: {
    fontFamily: FONT_FAMILY.bold,
    letterSpacing: -0.2
  },
  sectionSubtitle: {
    fontFamily: FONT_FAMILY.medium
  },
  outerCard: {
    borderRadius: 20,
    borderWidth: 1,
    padding: 12,
    gap: 10
  },
  flowRowCard: {
    borderRadius: 16,
    padding: 12,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 8
  },
  leftColumn: {
    width: 102,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    flexShrink: 0
  },
  botSquareTile: {
    width: 34,
    height: 34,
    borderRadius: 10,
    alignItems: 'center',
    justifyContent: 'center',
    overflow: 'hidden',
    flexShrink: 0
  },
  leftTextCol: {
    flex: 1,
    justifyContent: 'center'
  },
  botLabel: {
    fontFamily: FONT_FAMILY.bold
  },
  taskLabel: {
    fontFamily: FONT_FAMILY.medium,
    marginTop: 1
  },
  trackContainer: {
    flex: 1,
    height: 24,
    justifyContent: 'center',
    position: 'relative',
    marginHorizontal: 2
  },
  glidingPill: {
    position: 'absolute',
    left: 0,
    width: BADGE_WIDTH,
    height: 16,
    borderRadius: 8,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1.5,
    borderColor: '#FFFFFF'
  },
  rightColumn: {
    width: 118,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'flex-end',
    gap: 5,
    flexShrink: 0
  },
  rightTextCol: {
    flex: 1,
    alignItems: 'flex-end'
  },
  integrationName: {
    fontFamily: FONT_FAMILY.semibold
  },
  metricText: {
    fontFamily: FONT_FAMILY.semibold,
    fontVariant: ['tabular-nums'],
    marginTop: 1
  },
  integrationBadge: {
    width: 28,
    height: 28,
    borderRadius: 14,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
    flexShrink: 0
  },
  bottomStrip: {
    borderRadius: 12,
    borderWidth: 1,
    paddingHorizontal: 12,
    paddingVertical: 8,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 8
  },
  stripLeft: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8
  },
  stripText: {
    flex: 1,
    fontFamily: FONT_FAMILY.medium
  },
  latencyBadge: {
    flexShrink: 0,
    borderRadius: 999,
    borderWidth: 1,
    paddingHorizontal: 8,
    paddingVertical: 3
  },
  latencyText: {
    fontFamily: FONT_FAMILY.semibold,
    fontVariant: ['tabular-nums']
  }
});
