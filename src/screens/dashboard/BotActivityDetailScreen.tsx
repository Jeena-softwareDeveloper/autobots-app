import type { NativeStackScreenProps } from '@react-navigation/native-stack';
import { useQuery } from '@tanstack/react-query';
import { Activity } from 'lucide-react-native';
import React, { useState } from 'react';
import {
  FlatList,
  StyleSheet,
  Text,
  TouchableOpacity,
  View
} from 'react-native';
import { AppHeader } from '../../components/layout/AppHeader';
import { ScreenWrapper } from '../../components/layout/ScreenWrapper';
import { Button } from '../../components/ui/Button';
import { EmptyState } from '../../components/ui/EmptyState';
import { HeaderRefreshButton } from '../../components/ui/HeaderRefreshButton';
import { lightTap } from '../../native/haptics';
import type { AppStackParamList } from '../../navigation/navigationTypes';
import { activitiesService } from '../../services/activitiesService';
import { useTenantStore } from '../../store/tenantStore';
import { useResponsiveScale } from '../../theme/responsive';
import {
  getStatusPalette,
  mapBotRuntimeToUnifiedStatus
} from '../../theme/statusTokens';
import { FONT_FAMILY } from '../../theme/typography';
import { useAppTheme } from '../../theme/useAppTheme';
import { StatusFixLine } from '../../components/ui/StatusFixLine';
import type {
  BotActivityChannel,
  BotActivityRange,
  BotChannelActivityItem,
  BotRuntimeStatus
} from '../../types/activities.types';
import { formatPaiseToInr } from '../../utils/currency';
import { formatTimeAgoOrClock } from '../../utils/date';

type Props = NativeStackScreenProps<AppStackParamList, 'BotActivityDetail'>;

const RANGE_OPTIONS: Array<{ key: BotActivityRange; label: string }> = [
  { key: 'today', label: 'Today' },
  { key: '7d', label: '7 Days' },
  { key: 'all', label: 'All' }
];

const EMPTY_COPY: Record<BotActivityChannel, { title: string; description: string }> = {
  meta_ads: {
    title: 'No Meta Ads activity yet',
    description:
      'No Meta Ads leads captured yet. New leads will appear here automatically.'
  },
  whatsapp: {
    title: 'No WhatsApp activity yet',
    description:
      'No AI replies or bills shared on WhatsApp yet. Customer interactions will appear here.'
  },
  instagram: {
    title: 'No Instagram activity yet',
    description:
      'No Instagram leads or DM replies recorded yet. New activity will appear here automatically.'
  },
  upi_pay: {
    title: 'No UPI Pay activity yet',
    description:
      'No payment reminders or UPI links recorded yet. Collection updates will appear here.'
  }
};

function getHeaderStatusStyle(status: BotRuntimeStatus, isDark: boolean) {
  const unified = mapBotRuntimeToUnifiedStatus(status);
  const palette = getStatusPalette(unified, isDark);
  return {
    unified,
    label: palette.label,
    bg: palette.bg,
    border: palette.border,
    dot: palette.dotColor,
    text: palette.color
  };
}

function getActionBadgePalette(
  tone: BotChannelActivityItem['badgeTone'],
  isDark: boolean
) {
  switch (tone) {
    case 'blue':
      return isDark
        ? { bg: '#1E293B', text: '#93C5FD' }
        : { bg: '#EFF6FF', text: '#0052CC' };
    case 'green':
      return isDark
        ? { bg: '#052E16', text: '#4ADE80' }
        : { bg: '#DCFCE7', text: '#15803D' };
    case 'orange':
      return isDark
        ? { bg: '#451A03', text: '#FBBF24' }
        : { bg: '#FFF7ED', text: '#D97706' };
    case 'neutral':
    default:
      return isDark
        ? { bg: '#18181B', text: '#A1A1AA' }
        : { bg: '#F1F5F9', text: '#475569' };
  }
}

export function BotActivityDetailScreen({
  navigation,
  route
}: Props): React.JSX.Element {
  const { channel, title } = route.params;
  const activeTenantId = useTenantStore((s) => s.activeTenantId);
  const { colors, isDark } = useAppTheme();
  const { rf } = useResponsiveScale();

  const [range, setRange] = useState<BotActivityRange>('all');

  const detailQuery = useQuery({
    queryKey: ['bot-channel-activity', activeTenantId, channel, range],
    queryFn: () => activitiesService.getChannelActivities(channel, range, 50),
    enabled: Boolean(activeTenantId),
    retry: 1
  });

  const handlePressItem = (item: BotChannelActivityItem): void => {
    lightTap();
    if (item.entityType === 'lead') {
      navigation.navigate('LeadDetail', { leadId: item.entityId });
      return;
    }
    if (item.entityType === 'invoice') {
      navigation.navigate('InvoiceDetail', { invoiceId: item.entityId });
      return;
    }
    if (item.entityType === 'chat' && item.chatMeta) {
      navigation.navigate('ChatDetail', {
        conversationId: item.entityId,
        contactName: item.chatMeta.contactName,
        contactPhone: item.chatMeta.contactPhone,
        leadStatus: item.chatMeta.leadStatus
      });
    }
  };

  const statusMeta = getHeaderStatusStyle(
    detailQuery.data?.status ?? 'RUNNING',
    isDark
  );
  const stats = detailQuery.data?.stats ?? [];
  const items = detailQuery.data?.items ?? [];
  const cardBorder = isDark ? '#27272A' : '#E2E8F0';
  const emptyCopy = EMPTY_COPY[channel];

  const fixInfo =
    statusMeta.unified === 'disconnected'
      ? {
          tone: 'disconnected' as const,
          message: `${title} disconnected. Reconnect to sync live history.`,
          actionLabel: 'Reconnect',
          onPress: () => {
            const focusAppKey =
              channel === 'whatsapp'
                ? 'whatsapp'
                : channel === 'meta_ads'
                  ? 'meta_ads'
                  : channel === 'instagram'
                    ? 'instagram_business'
                    : channel === 'upi_pay'
                      ? 'razorpay'
                      : undefined;
            navigation.navigate(
              'Apps',
              focusAppKey ? { focusAppKey } : undefined
            );
          }
        }
      : statusMeta.unified === 'attention'
        ? {
            tone: 'attention' as const,
            message: `${title} needs attention. Enable skill in AI Assistant.`,
            actionLabel: 'Fix',
            onPress: () => navigation.navigate('BotConfig')
          }
        : null;

  const listHeader = (
    <View style={styles.listHeaderWrap}>
      {fixInfo ? (
        <StatusFixLine
          tone={fixInfo.tone}
          message={fixInfo.message}
          actionLabel={fixInfo.actionLabel}
          onPress={fixInfo.onPress}
        />
      ) : null}
      {stats.length > 0 ? (
        <View style={styles.statsRow}>
          {stats.map((stat) => (
            <View
              key={stat.label}
              style={[
                styles.statCard,
                {
                  backgroundColor: colors.surface,
                  borderColor: cardBorder
                }
              ]}
            >
              <Text
                numberOfLines={1}
                style={[styles.statLabel, { fontSize: rf(12) }]}
              >
                {stat.label}
              </Text>
              <Text
                numberOfLines={1}
                style={[
                  styles.statValue,
                  { fontSize: rf(18), color: colors.textPrimary }
                ]}
              >
                {stat.value}
              </Text>
            </View>
          ))}
        </View>
      ) : null}

      <View style={styles.filterRow}>
        {RANGE_OPTIONS.map((opt) => {
          const active = range === opt.key;
          return (
            <TouchableOpacity
              key={opt.key}
              activeOpacity={0.78}
              onPress={() => {
                lightTap();
                setRange(opt.key);
              }}
              style={[
                styles.filterPill,
                {
                  backgroundColor: active
                    ? '#0052CC'
                    : isDark
                      ? '#18181B'
                      : '#F1F5F9',
                  borderColor: active ? '#0052CC' : cardBorder
                }
              ]}
              accessibilityRole="button"
              accessibilityState={{ selected: active }}
            >
              <Text
                style={[
                  styles.filterText,
                  {
                    fontSize: rf(12.5),
                    color: active
                      ? '#FFFFFF'
                      : isDark
                        ? '#A1A1AA'
                        : '#64748B'
                  }
                ]}
              >
                {opt.label}
              </Text>
            </TouchableOpacity>
          );
        })}
      </View>
    </View>
  );

  return (
    <ScreenWrapper
      edges={['top', 'bottom']}
      noPadding
      header={
        <AppHeader
          variant="contextual"
          title="Channel History"
          onBack={() => navigation.goBack()}
          rightAction={
            <View style={styles.headerRightWrap}>
              <HeaderRefreshButton
                isRefreshing={detailQuery.isFetching}
                onPress={() => void detailQuery.refetch()}
                accessibilityLabel={`Refresh ${title} channel history`}
              />
              <View
                style={[
                  styles.headerStatusPill,
                  {
                    backgroundColor: statusMeta.bg,
                    borderColor: statusMeta.border
                  }
                ]}
              >
                <View
                  style={[
                    styles.headerStatusDot,
                    { backgroundColor: statusMeta.dot }
                  ]}
                />
                <Text
                  style={[
                    styles.headerStatusText,
                    { fontSize: rf(12), color: statusMeta.text }
                  ]}
                >
                  {statusMeta.label}
                </Text>
              </View>
            </View>
          }
        />
      }
    >
      {detailQuery.isLoading ? (
        <View style={styles.listContent}>
          <View style={styles.statsRow}>
            {[0, 1, 2].map((idx) => (
              <View
                key={idx}
                style={[
                  styles.statCard,
                  styles.skeletonStat,
                  {
                    backgroundColor: colors.surface,
                    borderColor: cardBorder
                  }
                ]}
              />
            ))}
          </View>
          {[0, 1, 2].map((idx) => (
            <View
              key={idx}
              style={[
                styles.activityCard,
                {
                  backgroundColor: colors.surface,
                  borderColor: cardBorder
                }
              ]}
            >
              <View
                style={[
                  styles.skeletonBarShort,
                  { backgroundColor: isDark ? '#27272A' : '#E2E8F0' }
                ]}
              />
              <View
                style={[
                  styles.skeletonBarLong,
                  { backgroundColor: isDark ? '#18181B' : '#F1F5F9' }
                ]}
              />
            </View>
          ))}
        </View>
      ) : detailQuery.isError ? (
        <View style={styles.listContent}>
          {listHeader}
          <View
            style={[
              styles.errorCard,
              {
                backgroundColor: colors.surface,
                borderColor: cardBorder
              }
            ]}
          >
            <Text
              style={[
                styles.errorTitle,
                { fontSize: rf(15), color: colors.textPrimary }
              ]}
            >
              Unable to load activity history
            </Text>
            <Text style={[styles.errorSub, { fontSize: rf(13) }]}>
              Check your connection and try again.
            </Text>
            <Button
              label="Retry"
              onPress={() => void detailQuery.refetch()}
              style={styles.retryBtn}
            />
          </View>
        </View>
      ) : (
        <FlatList
          data={items}
          keyExtractor={(item) => item.id}
          contentContainerStyle={styles.listContent}
          ListHeaderComponent={listHeader}
          overScrollMode="never"
          showsVerticalScrollIndicator={false}
          renderItem={({ item }) => {
            const badgePalette = getActionBadgePalette(item.badgeTone, isDark);
            const displayAmount = item.amountPaise
              ? formatPaiseToInr(item.amountPaise)
              : item.amount;

            return (
              <TouchableOpacity
                activeOpacity={0.78}
                onPress={() => handlePressItem(item)}
                style={[
                  styles.activityCard,
                  {
                    backgroundColor: colors.surface,
                    borderColor: cardBorder
                  }
                ]}
                accessibilityRole="button"
              >
                <View style={styles.cardTopRow}>
                  <View
                    style={[
                      styles.actionPill,
                      { backgroundColor: badgePalette.bg }
                    ]}
                  >
                    <Text
                      style={[
                        styles.actionPillText,
                        { fontSize: rf(11.5), color: badgePalette.text }
                      ]}
                    >
                      {item.actionBadge}
                    </Text>
                  </View>

                  <Text style={[styles.timeText, { fontSize: rf(11.5) }]}>
                    {formatTimeAgoOrClock(item.createdAt)}
                  </Text>
                </View>

                <View style={styles.titleRow}>
                  <Text
                    numberOfLines={1}
                    style={[
                      styles.itemTitle,
                      { fontSize: rf(14.5), color: colors.textPrimary }
                    ]}
                  >
                    {item.title}
                  </Text>
                  {displayAmount ? (
                    <Text
                      style={[
                        styles.amountText,
                        { fontSize: rf(13.5), color: colors.textPrimary }
                      ]}
                    >
                      {displayAmount}
                    </Text>
                  ) : null}
                </View>

                <Text
                  numberOfLines={2}
                  style={[styles.itemDescription, { fontSize: rf(13) }]}
                >
                  {item.description}
                </Text>
              </TouchableOpacity>
            );
          }}
          ListEmptyComponent={
            <EmptyState
              card
              icon={<Activity size={24} color="#0052CC" />}
              title={emptyCopy.title}
              description={emptyCopy.description}
            />
          }
        />
      )}
    </ScreenWrapper>
  );
}

const styles = StyleSheet.create({
  headerRightWrap: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8
  },
  headerStatusPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 999,
    borderWidth: 1
  },
  headerStatusDot: {
    width: 6,
    height: 6,
    borderRadius: 3
  },
  headerStatusText: {
    fontFamily: FONT_FAMILY.semibold
  },
  listContent: {
    flexGrow: 1,
    paddingHorizontal: 16,
    paddingVertical: 16,
    gap: 12
  },
  listHeaderWrap: {
    gap: 14,
    marginBottom: 4
  },
  statsRow: {
    flexDirection: 'row',
    gap: 10
  },
  statCard: {
    flex: 1,
    borderRadius: 14,
    borderWidth: 1,
    padding: 12,
    gap: 4
  },
  statLabel: {
    fontFamily: FONT_FAMILY.medium,
    color: '#64748B'
  },
  statValue: {
    fontFamily: FONT_FAMILY.bold,
    fontVariant: ['tabular-nums']
  },
  filterRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8
  },
  filterPill: {
    borderRadius: 999,
    borderWidth: 1,
    paddingHorizontal: 14,
    paddingVertical: 7
  },
  filterText: {
    fontFamily: FONT_FAMILY.semibold
  },
  activityCard: {
    borderRadius: 16,
    borderWidth: 1,
    padding: 14,
    gap: 8
  },
  cardTopRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 8
  },
  actionPill: {
    borderRadius: 999,
    paddingHorizontal: 10,
    paddingVertical: 4
  },
  actionPillText: {
    fontFamily: FONT_FAMILY.semibold
  },
  timeText: {
    fontFamily: FONT_FAMILY.regular,
    color: '#64748B',
    fontVariant: ['tabular-nums']
  },
  titleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 8
  },
  itemTitle: {
    flex: 1,
    fontFamily: FONT_FAMILY.semibold
  },
  amountText: {
    fontFamily: FONT_FAMILY.bold,
    fontVariant: ['tabular-nums'],
    flexShrink: 0
  },
  itemDescription: {
    fontFamily: FONT_FAMILY.regular,
    color: '#64748B',
    lineHeight: 19
  },
  skeletonStat: {
    height: 68
  },
  skeletonBarShort: {
    width: '45%',
    height: 14,
    borderRadius: 7
  },
  skeletonBarLong: {
    width: '85%',
    height: 12,
    borderRadius: 6
  },
  errorCard: {
    borderRadius: 16,
    borderWidth: 1,
    padding: 20,
    alignItems: 'center',
    gap: 8
  },
  errorTitle: {
    fontFamily: FONT_FAMILY.bold,
    textAlign: 'center'
  },
  errorSub: {
    fontFamily: FONT_FAMILY.regular,
    color: '#64748B',
    textAlign: 'center'
  },
  retryBtn: {
    marginTop: 6
  }
});
