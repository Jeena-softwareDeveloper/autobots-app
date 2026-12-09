import {
  ArrowLeftRight,
  Bot,
  ChevronRight,
  IndianRupee,
  Link2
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
  BotFlowRowKey,
  LiveBotFlowItem
} from '../../types/activities.types';
import type {
  IntegrationCatalogItem,
  IntegrationCategory
} from '../../types/integrations.types';
import { formatPaiseToInr } from '../../utils/currency';
import { AppBrandLogo } from '../apps/AppBrandLogo';
import { Button } from '../ui/Button';
import { JeenuAvatar } from '../ui/JeenuAvatar';

export interface LiveBotFlowCardProps {
  flows: LiveBotFlowItem[];
  connectedApps?: IntegrationCatalogItem[];
  latencyMs: number;
  selectedRowKey?: BotFlowRowKey;
  onSelectRow?: (row: LiveBotFlowItem) => void;
  onSelectConnectedApp?: (app: IntegrationCatalogItem) => void;
  onPressStatusBar?: () => void;
}

const BADGE_WIDTH = 22;

function toCategory(raw?: string): IntegrationCategory {
  if (
    raw === 'MARKETING' ||
    raw === 'COMMUNICATION' ||
    raw === 'PRODUCTIVITY' ||
    raw === 'COMMERCE' ||
    raw === 'CRM'
  ) {
    return raw;
  }
  return 'PRODUCTIVITY';
}

function getRowBadgePalette(wireColor: string, isDark: boolean) {
  if (wireColor === '#16A34A') {
    return {
      bg: isDark ? '#052E16' : '#ECFDF5',
      iconColor: isDark ? '#4ADE80' : '#16A34A',
      botTileBg: isDark ? '#052E16' : '#ECFDF5'
    };
  }
  if (wireColor === '#EA580C') {
    return {
      bg: isDark ? '#431407' : '#FFF7ED',
      iconColor: isDark ? '#FB923C' : '#EA580C',
      botTileBg: isDark ? '#431407' : '#FFF7ED'
    };
  }
  return {
    bg: isDark ? '#1E3A8A' : '#EFF6FF',
    iconColor: isDark ? '#93C5FD' : '#2563EB',
    botTileBg: isDark ? '#172554' : '#EFF6FF'
  };
}

function getRowRuntimeState(row: LiveBotFlowItem, isDark: boolean): {
  active: boolean;
  unifiedStatus: 'active' | 'attention' | 'disconnected';
  wireColor: string;
  statusColor: string;
  statusBg: string;
  statusBorder: string;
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
      statusBg: palette.bg,
      statusBorder: palette.border,
      statusText: 'Offline'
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
      statusBg: palette.bg,
      statusBorder: palette.border,
      statusText: 'Action Needed'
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
    statusBg: isDark ? '#052E16' : '#ECFDF5',
    statusBorder: isDark ? '#166534' : '#BBF7D0',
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
  connectedApps = [],
  latencyMs,
  selectedRowKey,
  onSelectRow,
  onSelectConnectedApp,
  onPressStatusBar
}: LiveBotFlowCardProps): React.JSX.Element {
  const { colors, isDark } = useAppTheme();
  const { rf } = useResponsiveScale();

  const connectedFlows = flows.filter((item) => item.connected);
  const coveredFlowAppKeys = new Set(
    connectedFlows.map((row) =>
      (row.appKey || row.channelKey).trim().toLowerCase().replace(/-/g, '_')
    )
  );

  const extraConnectedApps = connectedApps.filter((app) => {
    if (!app.connected) return false;
    const normalized = app.appKey.trim().toLowerCase().replace(/-/g, '_');
    return !coveredFlowAppKeys.has(normalized);
  });

  const totalConnectedCount = connectedFlows.length + extraConnectedApps.length;
  const fallbackFocusKey = connectedFlows[0]?.key;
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
        {totalConnectedCount === 0 ? (
          <View style={styles.emptyConnectedWrap}>
            <View
              style={[
                styles.emptyIconCircle,
                {
                  backgroundColor: isDark ? '#172554' : '#EFF6FF',
                  borderColor: isDark ? '#1E3A8A' : '#DBEAFE'
                }
              ]}
            >
              <Link2 size={18} strokeWidth={2} color="#2563EB" />
            </View>
            <View style={styles.emptyCopyCol}>
              <Text
                style={[
                  styles.emptyTitle,
                  { fontSize: rf(14), color: colors.textPrimary }
                ]}
              >
                No apps connected yet
              </Text>
              <Text
                style={[
                  styles.emptySubtitle,
                  { fontSize: rf(12), color: colors.textSecondary }
                ]}
              >
                Connect an app to see live bot sync here.
              </Text>
            </View>
            <Button
              label="Connect Apps"
              size="md"
              onPress={() => onPressStatusBar?.()}
              style={styles.emptyConnectBtn}
            />
          </View>
        ) : (
          <>
            {connectedFlows.map((row, index) => {
              const isFocused = row.key === effectiveFocusKey;
              const palette = getRowBadgePalette(row.wireColor, isDark);
              const runtime = getRowRuntimeState(row, isDark);
              const targetAppKey = row.appKey || row.channelKey;
              const isInternalUpi = targetAppKey === 'upi_pay' || targetAppKey === 'upi';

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
                        borderColor: isFocused ? '#0052CC' : colors.border,
                        borderWidth: isFocused ? 1.5 : 1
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
                          {row.taskName}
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
                        <View
                          style={[
                            styles.metricBadge,
                            {
                              backgroundColor: runtime.statusBg,
                              borderColor: runtime.statusBorder
                            }
                          ]}
                        >
                          <Text
                            numberOfLines={1}
                            style={[
                              styles.metricText,
                              {
                                fontSize: rf(10.5),
                                color: runtime.statusColor
                              }
                            ]}
                          >
                            {runtime.statusText}
                          </Text>
                        </View>
                      </View>
                      {!isInternalUpi ? (
                        <AppBrandLogo
                          appKey={targetAppKey}
                          category={toCategory(row.category)}
                          logoUrl={row.logoUrl}
                          isDark={isDark}
                          size={18}
                          boxSize={30}
                        />
                      ) : (
                        <View
                          style={[
                            styles.integrationBadge,
                            {
                              backgroundColor: palette.bg,
                              borderColor: colors.border
                            }
                          ]}
                        >
                          <IndianRupee
                            size={14}
                            strokeWidth={2.2}
                            color={palette.iconColor}
                          />
                        </View>
                      )}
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

            {extraConnectedApps.map((app, index) => (
              <View key={app.appKey}>
                <TouchableOpacity
                  activeOpacity={0.78}
                  onPress={() => {
                    lightTap();
                    onSelectConnectedApp?.(app);
                  }}
                  style={[
                    styles.flowRowCard,
                    {
                      backgroundColor: isDark ? colors.elevated : '#FFFFFF',
                      borderColor: colors.border,
                      borderWidth: 1
                    }
                  ]}
                  accessibilityRole="button"
                  accessibilityLabel={`${app.displayName} connected`}
                >
                  <View style={styles.leftColumn}>
                    <View
                      style={[
                        styles.botSquareTile,
                        { backgroundColor: isDark ? '#052E16' : '#ECFDF5' }
                      ]}
                    >
                      <JeenuAvatar size="sm" isActive />
                    </View>
                    <View style={styles.leftTextCol}>
                      <Text
                        numberOfLines={1}
                        style={[
                          styles.botLabel,
                          { fontSize: rf(12.5), color: colors.textPrimary }
                        ]}
                      >
                        Jeenu AI
                      </Text>
                      <Text
                        numberOfLines={1}
                        style={[
                          styles.taskLabel,
                          { fontSize: rf(11), color: colors.textMuted }
                        ]}
                      >
                        App Sync
                      </Text>
                    </View>
                  </View>

                  <AnimatedBotTrack
                    wireColor="#16A34A"
                    active
                    delayMs={(connectedFlows.length + index) * 240}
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
                        {app.displayName}
                      </Text>
                      <View
                        style={[
                          styles.metricBadge,
                          {
                            backgroundColor: isDark ? '#052E16' : '#ECFDF5',
                            borderColor: isDark ? '#166534' : '#BBF7D0'
                          }
                        ]}
                      >
                        <Text
                          numberOfLines={1}
                          style={[
                            styles.metricText,
                            {
                              fontSize: rf(10.5),
                              color: '#16A34A'
                            }
                          ]}
                        >
                          Connected
                        </Text>
                      </View>
                    </View>
                    <AppBrandLogo
                      appKey={app.appKey}
                      category={app.category}
                      logoUrl={app.logoUrl}
                      isDark={isDark}
                      size={18}
                      boxSize={30}
                    />
                    <ChevronRight
                      size={14}
                      strokeWidth={2}
                      color={colors.textMuted}
                    />
                  </View>
                </TouchableOpacity>
              </View>
            ))}
          </>
        )}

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
              color={totalConnectedCount > 0 ? '#16A34A' : colors.textSecondary}
            />
            <Text
              numberOfLines={1}
              style={[
                styles.stripText,
                { fontSize: rf(12), color: colors.textSecondary }
              ]}
            >
              {totalConnectedCount > 0
                ? `Synced ${totalConnectedCount} connected app${totalConnectedCount > 1 ? 's' : ''}`
                : 'Connect apps to sync live'}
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
    width: 136,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'flex-end',
    gap: 5,
    flexShrink: 0
  },
  rightTextCol: {
    flex: 1,
    minWidth: 0,
    alignItems: 'flex-end',
    gap: 2
  },
  metricBadge: {
    flexShrink: 0,
    alignSelf: 'flex-end',
    borderRadius: 999,
    borderWidth: 1,
    paddingHorizontal: 7,
    paddingVertical: 2
  },
  integrationName: {
    fontFamily: FONT_FAMILY.semibold
  },
  metricText: {
    fontFamily: FONT_FAMILY.bold,
    fontVariant: ['tabular-nums']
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
  },
  emptyConnectedWrap: {
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 14,
    paddingHorizontal: 10,
    gap: 10
  },
  emptyIconCircle: {
    width: 40,
    height: 40,
    borderRadius: 20,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center'
  },
  emptyCopyCol: {
    alignItems: 'center',
    gap: 3
  },
  emptyTitle: {
    fontFamily: FONT_FAMILY.semibold,
    textAlign: 'center'
  },
  emptySubtitle: {
    fontFamily: FONT_FAMILY.regular,
    textAlign: 'center'
  },
  emptyConnectBtn: {
    minHeight: 40,
    paddingHorizontal: 18
  }
});
