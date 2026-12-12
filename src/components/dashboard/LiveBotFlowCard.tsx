import {
  ArrowLeftRight,
  ChevronRight,
  IndianRupee,
  Link2
} from 'lucide-react-native';
import React, { useEffect, useState } from 'react';
import { StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import Animated, {
  Easing,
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
import walkSheet from '../../assets/images/jeenu_walk_sheet.png';
import { AppBrandLogo } from '../apps/AppBrandLogo';
import { Button } from '../ui/Button';
import { useAssistantName } from '../../store/assistantNameStore';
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

const SPRITE_WALK_FRAMES = 8;
const SPRITE_FRAMES = SPRITE_WALK_FRAMES * 2;
const SPRITE_SIZE = 40;
const SPRITE_OVERHANG = 10;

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

function getRowRuntimeState(
  row: LiveBotFlowItem,
  isDark: boolean
): { active: boolean; wireColor: string } {
  if (!row.connected || !row.enabled) {
    const palette = getStatusPalette(
      mapBotRuntimeToUnifiedStatus(row.connected ? 'PAUSED' : 'OFFLINE'),
      isDark
    );
    return { active: false, wireColor: palette.dotColor };
  }
  return { active: true, wireColor: row.wireColor };
}

// Phases of one round trip, as fractions of the loop: walk out, pick up the sack, walk back, drop it.
const OUT_END = 0.42;
const PICKUP_END = 0.5;
const BACK_END = 0.92;

/** Where Jeenu is (0 = bot tile, 1 = app), which way it faces, its sprite frame and pickup hop. */
function walkState(t: number, stepsPerLeg: number) {
  'worklet';
  const stride = (p: number) => Math.floor(((p * stepsPerLeg) % 1) * SPRITE_WALK_FRAMES);
  if (t < OUT_END) {
    const p = t / OUT_END;
    return { along: p, facingLeft: false, frame: stride(p), hop: 0 };
  }
  if (t < PICKUP_END) {
    const p = (t - OUT_END) / (PICKUP_END - OUT_END);
    return p < 0.5
      ? { along: 1, facingLeft: false, frame: 0, hop: 0 }
      : { along: 1, facingLeft: false, frame: SPRITE_WALK_FRAMES, hop: Math.sin((p - 0.5) * 2 * Math.PI) * 3 };
  }
  if (t < BACK_END) {
    const p = (t - PICKUP_END) / (BACK_END - PICKUP_END);
    return { along: 1 - p, facingLeft: true, frame: SPRITE_WALK_FRAMES + stride(p), hop: 0 };
  }
  const dropped = (t - BACK_END) / (1 - BACK_END) >= 0.4;
  return { along: 0, facingLeft: !dropped, frame: dropped ? 0 : SPRITE_WALK_FRAMES, hop: 0 };
}

/**
 * Jeenu walks from the bot tile to the app, picks up a sack of data and carries it back.
 * The 3D bot is pre-rendered into `jeenu_walk_sheet.png`: 8 walk frames empty-handed, then 8
 * carrying the sack, all facing right (mirrored for the walk back).
 */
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
  const trip = useSharedValue(0);

  useEffect(() => {
    trip.value = 0;
    const timer = setTimeout(() => {
      trip.value = withRepeat(
        withTiming(1, { duration: active ? 5600 : 9000, easing: Easing.linear }),
        -1,
        false
      );
    }, delayMs);

    return () => {
      clearTimeout(timer);
    };
  }, [active, delayMs, trip]);

  // The sprite frames have empty space around the bot, so let the frame overhang the track ends.
  const startX = -SPRITE_OVERHANG;
  const endX = Math.max(trackWidth - SPRITE_SIZE + SPRITE_OVERHANG, startX + 16);
  const stepsPerLeg = Math.max(2, Math.round((endX - startX) / 14));

  const walkerStyle = useAnimatedStyle(() => {
    const s = walkState(trip.value, stepsPerLeg);
    return {
      opacity: active ? 1 : 0.6,
      transform: [
        { translateX: startX + (endX - startX) * s.along },
        { translateY: -s.hop },
        { scaleX: s.facingLeft ? -1 : 1 }
      ]
    };
  }, [active, startX, endX, stepsPerLeg]);

  const sheetStyle = useAnimatedStyle(() => ({
    transform: [{ translateX: -walkState(trip.value, stepsPerLeg).frame * SPRITE_SIZE }]
  }), [stepsPerLeg]);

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
      <Svg
        height={8}
        width="100%"
        viewBox="0 0 100 8"
        preserveAspectRatio="none"
        style={styles.trackLine}
      >
        <Line
          x1="2"
          y1="4"
          x2="98"
          y2="4"
          stroke={wireColor}
          strokeOpacity={active ? 0.85 : 0.45}
          strokeWidth={2}
          strokeDasharray="5 4"
        />
      </Svg>

      <Animated.View style={[styles.walker, walkerStyle]}>
        <Animated.Image
          source={walkSheet}
          style={[styles.walkSheet, sheetStyle]}
          fadeDuration={0}
        />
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
  const assistantName = useAssistantName();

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
          {assistantName} ↔ Connected Apps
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
    flexDirection: 'row',
    alignItems: 'center',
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
  trackContainer: {
    flex: 1,
    height: SPRITE_SIZE,
    marginVertical: -4,
    position: 'relative',
    marginHorizontal: 2
  },
  // The dashed wire sits under the sprite's feet so Jeenu walks along it.
  trackLine: {
    position: 'absolute',
    left: 0,
    right: 0,
    bottom: 0
  },
  walker: {
    position: 'absolute',
    left: 0,
    top: 0,
    width: SPRITE_SIZE,
    height: SPRITE_SIZE,
    overflow: 'hidden'
  },
  walkSheet: {
    width: SPRITE_SIZE * SPRITE_FRAMES,
    height: SPRITE_SIZE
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
  integrationName: {
    fontFamily: FONT_FAMILY.semibold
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
