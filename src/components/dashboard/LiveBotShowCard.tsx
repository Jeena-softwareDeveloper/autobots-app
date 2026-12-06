import {
  Activity,
  IndianRupee,
  Infinity as InfinityIcon,
  MessageCircle
} from 'lucide-react-native';
import React, { useEffect } from 'react';
import { Pressable, Text, View } from 'react-native';
import Animated, {
  Easing,
  useAnimatedProps,
  useSharedValue,
  withRepeat,
  withTiming
} from 'react-native-reanimated';
import Svg, { Line } from 'react-native-svg';
import { BOT_BRAND } from '../../config/brand';
import { lightTap } from '../../native/haptics';
import { formatPaiseToInr } from '../../utils/currency';
import { JeenuAvatar } from '../ui/JeenuAvatar';

type JeenuBotTint = 'slate' | 'green' | 'blue' | 'amber';

const AnimatedSvgLine = Animated.createAnimatedComponent(Line);

export type BotShowRowKey = 'lead_fetch' | 'ad_chats' | 'pixel_sync' | 'conversion';

export interface LiveBotShowCardProps {
  metaConnected: boolean;
  whatsappConnected: boolean;
  upiConnected: boolean;
  leadsToday: number;
  activeChatsCount: number;
  hotLeadsCount: number;
  totalLeadsCount: number;
  collectedTodayPaise: string;
  aiCloserEnabled: boolean;
  autoOutreachEnabled: boolean;
  autoRecoveryEnabled: boolean;
  onNavigateRow: (key: BotShowRowKey) => void;
  onPressStatusTicker: () => void;
}

interface RowDefinition {
  key: BotShowRowKey;
  title: string;
  targetLabel: string;
  metricText: string;
  metricColorClass: string;
  tint: JeenuBotTint;
  wireColor: string;
  connected: boolean;
  targetIconBgClass: string;
  targetIcon: React.ReactNode;
}

function AnimatedDashedWire({
  color,
  tint
}: {
  color: string;
  tint: JeenuBotTint;
}): React.JSX.Element {
  const dashOffset = useSharedValue(18);

  useEffect(() => {
    dashOffset.value = withRepeat(
      withTiming(0, {
        duration: 1200,
        easing: Easing.linear
      }),
      -1,
      false
    );
  }, [dashOffset]);

  const animatedLineProps = useAnimatedProps(() => ({
    strokeDashoffset: dashOffset.value
  }));

  return (
    <View className="mx-1.5 h-7 flex-1 items-center justify-center">
      <Svg height={16} width="100%" viewBox="0 0 100 16" preserveAspectRatio="none">
        <AnimatedSvgLine
          x1="2"
          y1="8"
          x2="98"
          y2="8"
          stroke={color}
          strokeWidth={2}
          strokeDasharray="5 4"
          animatedProps={animatedLineProps}
        />
      </Svg>

      <View className="absolute items-center justify-center">
        <View
          style={{
            width: 12,
            height: 12,
            backgroundColor:
              tint === 'green'
                ? '#16A34A'
                : tint === 'blue'
                  ? '#2563EB'
                  : tint === 'amber'
                    ? '#D97706'
                    : '#475569'
          }}
          className="rounded-full border-2 border-white"
        />
      </View>
    </View>
  );
}

export function LiveBotShowCard({
  metaConnected,
  whatsappConnected,
  upiConnected,
  leadsToday,
  activeChatsCount,
  hotLeadsCount,
  totalLeadsCount,
  collectedTodayPaise,
  aiCloserEnabled,
  autoOutreachEnabled,
  autoRecoveryEnabled,
  onNavigateRow,
  onPressStatusTicker
}: LiveBotShowCardProps): React.JSX.Element {
  const matchRate =
    totalLeadsCount > 0
      ? Math.min(100, Math.round((hotLeadsCount / totalLeadsCount) * 100))
      : 0;

  const allRows: RowDefinition[] = [
    {
      key: 'lead_fetch',
      title: 'Lead Fetch',
      targetLabel: 'Meta Ads',
      metricText: `+${leadsToday}`,
      metricColorClass: 'text-[#16A34A]',
      tint: 'slate',
      wireColor: '#2563EB',
      connected: metaConnected && autoOutreachEnabled,
      targetIconBgClass: 'bg-[#EFF6FF]',
      targetIcon: <InfinityIcon size={16} strokeWidth={2} color="#2563EB" />
    },
    {
      key: 'ad_chats',
      title: 'Ad Chats',
      targetLabel: 'WhatsApp',
      metricText: `+${activeChatsCount}`,
      metricColorClass: 'text-[#2563EB]',
      tint: 'green',
      wireColor: '#16A34A',
      connected: whatsappConnected && aiCloserEnabled,
      targetIconBgClass: 'bg-[#ECFDF5]',
      targetIcon: <MessageCircle size={16} strokeWidth={2} color="#16A34A" />
    },
    {
      key: 'pixel_sync',
      title: 'AI Qualifier',
      targetLabel: 'Meta Ads',
      metricText: totalLeadsCount > 0 ? `${matchRate}% hot` : `${hotLeadsCount} hot`,
      metricColorClass: 'text-[#16A34A]',
      tint: 'blue',
      wireColor: '#2563EB',
      connected: (metaConnected || whatsappConnected) && aiCloserEnabled,
      targetIconBgClass: 'bg-[#EFF6FF]',
      targetIcon: <InfinityIcon size={16} strokeWidth={2} color="#2563EB" />
    },
    {
      key: 'conversion',
      title: 'Conversion',
      targetLabel: 'UPI Vasool',
      metricText: formatPaiseToInr(collectedTodayPaise),
      metricColorClass: 'text-[#D97706]',
      tint: 'amber',
      wireColor: '#D97706',
      connected: upiConnected && autoRecoveryEnabled,
      targetIconBgClass: 'bg-[#FFF7ED]',
      targetIcon: <IndianRupee size={15} strokeWidth={2} color="#D97706" />
    }
  ];

  const activeRows = allRows.filter((row) => row.connected);
  const liveChannelsCount = activeRows.length;
  const bothPrimaryLive = metaConnected && whatsappConnected;

  return (
    <View>
      <View className="mb-2.5 flex-row items-center justify-between px-0.5">
        <Text
          style={{ fontSize: 19, fontWeight: '700', letterSpacing: -0.3 }}
          className="text-[#0F172A]"
        >
          Live Bot Show
        </Text>
        <Text style={{ fontSize: 12.5, fontWeight: '500' }} className="text-[#64748B]">
          {BOT_BRAND.title} · {liveChannelsCount} active
        </Text>
      </View>

      <View className="rounded-2xl border border-[#E2E8F0] bg-white p-3">
        {activeRows.length === 0 ? (
          <Pressable
            onPress={() => {
              lightTap();
              onPressStatusTicker();
            }}
            android_ripple={{ color: 'rgba(0, 0, 0, 0.05)' }}
            style={({ pressed }) => (pressed ? { opacity: 0.82 } : undefined)}
            className="flex-row items-center gap-3 rounded-2xl border border-[#E2E8F0] bg-white px-3 py-3"
            accessibilityRole="button"
          >
            <JeenuAvatar size="md" />
            <View className="flex-1">
              <Text style={{ fontSize: 13.5, fontWeight: '600' }} className="text-[#0F172A]">
                No bots connected yet
              </Text>
              <Text style={{ fontSize: 12 }} className="mt-0.5 text-[#64748B]">
                Connect WhatsApp, Meta Ads, or UPI to activate {BOT_BRAND.title}
              </Text>
            </View>
          </Pressable>
        ) : (
          <View className="gap-2">
            {activeRows.map((row) => (
              <Pressable
                key={row.key}
                onPress={() => {
                  lightTap();
                  onNavigateRow(row.key);
                }}
                android_ripple={{ color: 'rgba(0, 0, 0, 0.05)' }}
                style={({ pressed }) => (pressed ? { opacity: 0.82 } : undefined)}
                className="min-h-[62px] flex-row items-center rounded-2xl border border-[#E2E8F0] bg-white px-2.5 py-2"
                accessibilityRole="button"
                accessibilityLabel={`${BOT_BRAND.title} ${row.title} to ${row.targetLabel}`}
              >
                <View className="flex-row items-center gap-2.5" style={{ width: 124 }}>
                  <JeenuAvatar size="md" />
                  <View className="flex-1">
                    <Text
                      numberOfLines={1}
                      style={{ fontSize: 12, fontWeight: '600' }}
                      className="text-[#0F172A]"
                    >
                      {BOT_BRAND.title}
                    </Text>
                    <Text
                      numberOfLines={1}
                      style={{ fontSize: 11.5 }}
                      className="text-[#475569]"
                    >
                      {row.title}
                    </Text>
                  </View>
                </View>

                <AnimatedDashedWire color={row.wireColor} tint={row.tint} />

                <View
                  className="flex-row items-center justify-end gap-2"
                  style={{ minWidth: 108 }}
                >
                  <View className="items-end">
                    <Text
                      numberOfLines={1}
                      style={{ fontSize: 12, fontWeight: '600' }}
                      className="text-[#0F172A]"
                    >
                      {row.targetLabel}
                    </Text>
                    <Text
                      numberOfLines={1}
                      style={{
                        fontSize: 11.5,
                        fontWeight: '700',
                        fontVariant: ['tabular-nums']
                      }}
                      className={row.metricColorClass}
                    >
                      {row.metricText}
                    </Text>
                  </View>
                  <View
                    style={{ width: 32, height: 32 }}
                    className={`items-center justify-center rounded-full border border-[#E2E8F0] ${row.targetIconBgClass}`}
                  >
                    {row.targetIcon}
                  </View>
                </View>
              </Pressable>
            ))}
          </View>
        )}

        <Pressable
          onPress={() => {
            lightTap();
            onPressStatusTicker();
          }}
          android_ripple={{ color: 'rgba(0, 0, 0, 0.05)' }}
          style={({ pressed }) => (pressed ? { opacity: 0.78 } : undefined)}
          className="mt-2.5 flex-row items-center justify-between rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] px-3 py-2"
          accessibilityRole="button"
        >
          <View className="flex-1 flex-row items-center gap-2 pr-2">
            <Activity
              size={14}
              strokeWidth={2}
              color={bothPrimaryLive ? '#16A34A' : '#475569'}
            />
            <Text
              numberOfLines={1}
              style={{ fontSize: 12, fontWeight: '500' }}
              className="flex-1 text-[#475569]"
            >
              {bothPrimaryLive
                ? `${BOT_BRAND.title} synced with Meta & WhatsApp`
                : 'Connect Meta Ads & WhatsApp to go live'}
            </Text>
          </View>
          <View className="rounded-full bg-[#ECFDF5] px-2 py-0.5">
            <Text
              style={{
                fontSize: 11,
                fontWeight: '700',
                fontVariant: ['tabular-nums']
              }}
              className="text-[#16A34A]"
            >
              {liveChannelsCount} live
            </Text>
          </View>
        </Pressable>
      </View>
    </View>
  );
}
