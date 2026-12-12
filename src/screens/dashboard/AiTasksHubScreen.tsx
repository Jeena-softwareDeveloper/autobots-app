import type { NativeStackScreenProps } from '@react-navigation/native-stack';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import {
  ArrowUpRight,
  Check,
  Clock,
  Pause,
  Play,
  ShieldCheck,
  X,
  Zap
} from 'lucide-react-native';
import React, { useState } from 'react';
import {
  ActivityIndicator,
  Linking,
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { AppBrandLogo } from '../../components/apps/AppBrandLogo';
import { IntegrationHealthBanner } from '../../components/diagnostics/IntegrationHealthBanner';
import { AppHeader } from '../../components/layout/AppHeader';
import { ScreenWrapper } from '../../components/layout/ScreenWrapper';
import { EmptyState } from '../../components/ui/EmptyState';
import { HeaderRefreshButton } from '../../components/ui/HeaderRefreshButton';
import { errorPulse, lightTap, successPulse } from '../../native/haptics';
import type { AppStackParamList } from '../../navigation/navigationTypes';
import { jeenuService } from '../../services/jeenuService';
import { useAssistantName } from '../../store/assistantNameStore';
import { useTenantStore } from '../../store/tenantStore';
import { useToastStore } from '../../store/toastStore';
import { useResponsiveScale } from '../../theme/responsive';
import { CARD_ELEVATION, DESIGN_TOKENS } from '../../theme/tokens';
import { FONT_FAMILY } from '../../theme/typography';
import { useAppTheme } from '../../theme/useAppTheme';
import type {
  JeenuTasksHubExecution,
  JeenuTasksHubMonitor,
  JeenuTasksHubPendingApproval
} from '../../types/jeenu.types';
import { formatTimeAgoOrClock } from '../../utils/date';

type Props = NativeStackScreenProps<AppStackParamList, 'AiTasksHub'>;

type HubTab = 'approvals' | 'schedules' | 'history';

export function AiTasksHubScreen({ navigation }: Props): React.JSX.Element {
  const insets = useSafeAreaInsets();
  const assistantName = useAssistantName();
  const queryClient = useQueryClient();
  const activeTenantId = useTenantStore((s) => s.activeTenantId);
  const showToast = useToastStore((s) => s.showToast);
  const { colors, isDark } = useAppTheme();
  const { rf } = useResponsiveScale();

  const [activeTab, setActiveTab] = useState<HubTab>('approvals');
  const [busyId, setBusyId] = useState<string | null>(null);

  const hubQuery = useQuery({
    queryKey: ['jeenu-tasks-hub', activeTenantId],
    queryFn: () => jeenuService.getTasksHub(),
    enabled: Boolean(activeTenantId),
    refetchInterval: 20000,
    staleTime: 8000
  });

  const invalidateRelated = async (): Promise<void> => {
    await Promise.all([
      queryClient.invalidateQueries({ queryKey: ['jeenu-tasks-hub', activeTenantId] }),
      queryClient.invalidateQueries({ queryKey: ['activities-live', activeTenantId] }),
      queryClient.invalidateQueries({ queryKey: ['app-live-dashboard', activeTenantId] }),
      queryClient.invalidateQueries({ queryKey: ['dashboard-summary', activeTenantId] })
    ]);
  };

  const handleDecision = async (
    item: JeenuTasksHubPendingApproval,
    decision: 'APPROVE' | 'REJECT'
  ): Promise<void> => {
    if (busyId) return;
    lightTap();
    setBusyId(item.id);
    try {
      await jeenuService.approveAction({
        pendingActionId: item.id,
        decision
      });
      successPulse();
      showToast({
        type: 'success',
        message:
          decision === 'APPROVE'
            ? `${item.displayName}: ${item.actionName} executed!`
            : `Rejected ${item.actionName}`
      });
      await invalidateRelated();
    } catch (error) {
      errorPulse();
      showToast({
        type: 'error',
        message: error instanceof Error ? error.message : 'Unable to process action'
      });
    } finally {
      setBusyId(null);
    }
  };

  const handleToggleRule = async (rule: JeenuTasksHubMonitor): Promise<void> => {
    if (busyId) return;
    lightTap();
    setBusyId(rule.id);
    const nextActive = !rule.isActive;
    try {
      await jeenuService.toggleAutomationRule(rule.id, nextActive);
      successPulse();
      showToast({
        type: 'success',
        message: `${rule.name} ${nextActive ? 'resumed' : 'paused'}`
      });
      await invalidateRelated();
    } catch (error) {
      errorPulse();
      showToast({
        type: 'error',
        message: error instanceof Error ? error.message : 'Unable to update schedule'
      });
    } finally {
      setBusyId(null);
    }
  };

  const approvals = hubQuery.data?.pendingApprovals ?? [];
  const schedules = hubQuery.data?.scheduledMonitors ?? [];
  const history = hubQuery.data?.recentExecutions ?? [];

  const tabs: Array<{ key: HubTab; label: string; count: number }> = [
    { key: 'approvals', label: 'Approvals', count: approvals.length },
    { key: 'schedules', label: 'Schedules', count: schedules.filter((s) => s.isActive).length },
    { key: 'history', label: 'History', count: history.length }
  ];

  const renderApprovals = (items: JeenuTasksHubPendingApproval[]) => {
    if (items.length === 0) {
      return (
        <EmptyState
          icon={<ShieldCheck size={24} color={colors.textMuted} />}
          title="No pending approvals"
          description={`When ${assistantName} prepares a campaign, sheet update, or message for review, it appears here.`}
        />
      );
    }

    return items.map((item) => {
      const isBusy = busyId === item.id;
      return (
        <View
          key={item.id}
          style={[
            CARD_ELEVATION,
            styles.card,
            { backgroundColor: colors.surface, borderColor: colors.border }
          ]}
        >
          <View style={styles.cardTopRow}>
            <AppBrandLogo
              appKey={item.appKey}
              category="PRODUCTIVITY"
              logoUrl={item.logoUrl}
              isDark={isDark}
              size={18}
              boxSize={36}
            />
            <View style={styles.flexOne}>
              <Text
                numberOfLines={1}
                style={[styles.cardTitle, { fontSize: rf(14.5), color: colors.textPrimary }]}
              >
                {item.displayName} · {item.actionName}
              </Text>
              {item.summaryTitle ? (
                <Text
                  numberOfLines={2}
                  style={[styles.cardSub, { fontSize: rf(12.2), color: colors.textSecondary }]}
                >
                  {item.summaryTitle}
                </Text>
              ) : null}
            </View>
            <Text style={[styles.timeText, { fontSize: rf(11), color: colors.textMuted }]}>
              {formatTimeAgoOrClock(item.createdAt)}
            </Text>
          </View>

          <View style={styles.actionRow}>
            <TouchableOpacity
              activeOpacity={0.82}
              disabled={isBusy}
              onPress={() => void handleDecision(item, 'REJECT')}
              style={[
                styles.secondaryBtn,
                {
                  backgroundColor: isDark ? '#27272A' : '#F1F5F9',
                  borderColor: colors.border
                }
              ]}
              accessibilityRole="button"
            >
              <X size={14} color={colors.textSecondary} />
              <Text style={[styles.secondaryBtnText, { color: colors.textPrimary }]}>
                Reject
              </Text>
            </TouchableOpacity>
            <TouchableOpacity
              activeOpacity={0.85}
              disabled={isBusy}
              onPress={() => void handleDecision(item, 'APPROVE')}
              style={styles.primaryBtn}
              accessibilityRole="button"
            >
              {isBusy ? (
                <ActivityIndicator size="small" color="#FFFFFF" />
              ) : (
                <>
                  <Check size={14} strokeWidth={2.4} color="#FFFFFF" />
                  <Text style={styles.primaryBtnText}>Approve &amp; Execute</Text>
                </>
              )}
            </TouchableOpacity>
          </View>
        </View>
      );
    });
  };

  const renderSchedules = (items: JeenuTasksHubMonitor[]) => {
    if (items.length === 0) {
      return (
        <EmptyState
          icon={<Clock size={24} color={colors.textMuted} />}
          title="No active monitors or schedules"
          description={`Ask ${assistantName} to monitor an app event or set a recurring daily schedule.`}
        />
      );
    }

    return items.map((rule) => {
      const isBusy = busyId === rule.id;
      return (
        <View
          key={rule.id}
          style={[
            CARD_ELEVATION,
            styles.card,
            { backgroundColor: colors.surface, borderColor: colors.border }
          ]}
        >
          <View style={styles.cardTopRow}>
            <View
              style={[
                styles.ruleIconBox,
                { backgroundColor: isDark ? '#172554' : '#EFF6FF' }
              ]}
            >
              <Zap size={16} strokeWidth={2.2} color={DESIGN_TOKENS.primary} />
            </View>
            <View style={styles.flexOne}>
              <Text
                numberOfLines={2}
                style={[styles.cardTitle, { fontSize: rf(14), color: colors.textPrimary }]}
              >
                {rule.name}
              </Text>
              <Text
                numberOfLines={1}
                style={[styles.cardSub, { fontSize: rf(12), color: colors.textSecondary }]}
              >
                {rule.triggerAppKey}.{rule.triggerKey} → {rule.actionAppKey}.{rule.actionKey}
              </Text>
            </View>
            <View
              style={[
                styles.statusBadge,
                {
                  backgroundColor: rule.isActive
                    ? isDark
                      ? '#052E16'
                      : '#DCFCE7'
                    : isDark
                      ? '#451A03'
                      : '#FEF3C7'
                }
              ]}
            >
              <Text
                style={[
                  styles.statusBadgeText,
                  {
                    color: rule.isActive
                      ? isDark
                        ? '#4ADE80'
                        : '#15803D'
                      : isDark
                        ? '#FCD34D'
                        : '#B45309'
                  }
                ]}
              >
                {rule.isActive ? `Active · ${rule.runCount}` : 'Paused'}
              </Text>
            </View>
          </View>

          <TouchableOpacity
            activeOpacity={0.82}
            disabled={isBusy}
            onPress={() => void handleToggleRule(rule)}
            style={[
              styles.toggleRuleBtn,
              {
                backgroundColor: isDark ? colors.elevated : '#F8FAFC',
                borderColor: colors.border
              }
            ]}
            accessibilityRole="button"
          >
            {isBusy ? (
              <ActivityIndicator size="small" color={DESIGN_TOKENS.primary} />
            ) : rule.isActive ? (
              <>
                <Pause size={13} color="#D97706" />
                <Text style={[styles.toggleRuleText, { color: '#D97706' }]}>Pause</Text>
              </>
            ) : (
              <>
                <Play size={13} color={DESIGN_TOKENS.primary} />
                <Text style={[styles.toggleRuleText, { color: DESIGN_TOKENS.primary }]}>
                  Resume
                </Text>
              </>
            )}
          </TouchableOpacity>
        </View>
      );
    });
  };

  const renderHistory = (items: JeenuTasksHubExecution[]) => {
    if (items.length === 0) {
      return (
        <EmptyState
          icon={<Clock size={24} color={colors.textMuted} />}
          title="No execution history yet"
          description="Completed actions across your connected apps appear here with resource IDs."
        />
      );
    }

    return items.map((exec) => {
      const isOk = exec.status === 'EXECUTED';
      const isUncertain = exec.status === 'UNCERTAIN';
      return (
        <TouchableOpacity
          key={exec.id}
          activeOpacity={0.85}
          onPress={() => {
            lightTap();
            navigation.navigate('AppActivityDetail', {
              appKey: exec.appKey,
              title: exec.displayName,
              logoUrl: exec.logoUrl
            });
          }}
          style={[
            CARD_ELEVATION,
            styles.card,
            { backgroundColor: colors.surface, borderColor: colors.border }
          ]}
          accessibilityRole="button"
        >
          <View style={styles.cardTopRow}>
            <AppBrandLogo
              appKey={exec.appKey}
              category="PRODUCTIVITY"
              logoUrl={exec.logoUrl}
              isDark={isDark}
              size={18}
              boxSize={34}
            />
            <View style={styles.flexOne}>
              <Text
                numberOfLines={1}
                style={[styles.cardTitle, { fontSize: rf(13.8), color: colors.textPrimary }]}
              >
                {exec.displayName} · {exec.actionName}
              </Text>
              {exec.summary ? (
                <Text
                  numberOfLines={1}
                  style={[styles.cardSub, { fontSize: rf(11.8), color: colors.textSecondary }]}
                >
                  {exec.summary}
                </Text>
              ) : null}
            </View>
            <View
              style={[
                styles.statusBadge,
                {
                  backgroundColor: isOk
                    ? isDark
                      ? '#052E16'
                      : '#DCFCE7'
                    : isUncertain
                      ? isDark
                        ? '#451A03'
                        : '#FEF3C7'
                      : isDark
                        ? '#450A0A'
                        : '#FEE2E2'
                }
              ]}
            >
              <Text
                style={[
                  styles.statusBadgeText,
                  {
                    color: isOk
                      ? isDark
                        ? '#4ADE80'
                        : '#15803D'
                      : isUncertain
                        ? isDark
                          ? '#FCD34D'
                          : '#B45309'
                        : isDark
                          ? '#FCA5A5'
                          : '#DC2626'
                  }
                ]}
              >
                {isUncertain ? 'VERIFY' : exec.status}
              </Text>
            </View>
          </View>

          <View style={styles.historyFooter}>
            <Text style={[styles.timeText, { fontSize: rf(11.2), color: colors.textMuted }]}>
              {exec.resourceId ? `ID: ...${exec.resourceId.slice(-8)} · ` : ''}
              {formatTimeAgoOrClock(exec.timestamp)}
            </Text>
            {exec.externalUrl ? (
              <TouchableOpacity
                activeOpacity={0.8}
                onPress={() => void Linking.openURL(exec.externalUrl!)}
                style={styles.extLinkBtn}
                accessibilityRole="button"
              >
                <Text style={styles.extLinkText}>Open</Text>
                <ArrowUpRight size={13} color={DESIGN_TOKENS.primary} />
              </TouchableOpacity>
            ) : null}
          </View>
        </TouchableOpacity>
      );
    });
  };

  return (
    <ScreenWrapper edges={['left', 'right', 'top']} noPadding>
      <AppHeader
        variant="contextual"
        title="AI Tasks Hub"
        onBack={() => navigation.goBack()}
        rightAction={
          <HeaderRefreshButton
            isRefreshing={hubQuery.isFetching}
            onPress={() => void hubQuery.refetch()}
            accessibilityLabel="Refresh AI Tasks Hub"
          />
        }
      />

      <View style={styles.healthWrap}>
        <IntegrationHealthBanner
          tenantId={activeTenantId}
          onReconnect={(appKey) =>
            navigation.navigate(
              'Apps',
              appKey ? { focusAppKey: appKey, initialSearch: appKey } : undefined
            )
          }
        />
      </View>

      <View
        style={[
          styles.tabsBar,
          { backgroundColor: colors.surface, borderBottomColor: colors.border }
        ]}
      >
        {tabs.map((t) => {
          const active = activeTab === t.key;
          return (
            <TouchableOpacity
              key={t.key}
              activeOpacity={0.82}
              onPress={() => {
                lightTap();
                setActiveTab(t.key);
              }}
              style={[
                styles.tabChip,
                {
                  backgroundColor: active
                    ? DESIGN_TOKENS.primary
                    : isDark
                      ? colors.elevated
                      : '#F1F5F9'
                }
              ]}
              accessibilityRole="tab"
              accessibilityState={{ selected: active }}
            >
              <Text
                style={[
                  styles.tabText,
                  {
                    fontSize: rf(12.5),
                    color: active ? '#FFFFFF' : colors.textSecondary
                  }
                ]}
              >
                {t.label} ({t.count})
              </Text>
            </TouchableOpacity>
          );
        })}
      </View>

      <ScrollView
        style={styles.flexOne}
        contentContainerStyle={[
          styles.scrollContent,
          { paddingBottom: Math.max(insets.bottom, 16) + 24 }
        ]}
        showsVerticalScrollIndicator={false}
      >
        {hubQuery.isLoading && !hubQuery.data ? (
          <View style={styles.loadingWrap}>
            <ActivityIndicator size="small" color={DESIGN_TOKENS.primary} />
            <Text style={[styles.loadingText, { color: colors.textSecondary }]}>
              Loading tasks &amp; schedules...
            </Text>
          </View>
        ) : activeTab === 'approvals' ? (
          renderApprovals(approvals)
        ) : activeTab === 'schedules' ? (
          renderSchedules(schedules)
        ) : (
          renderHistory(history)
        )}
      </ScrollView>
    </ScreenWrapper>
  );
}

const styles = StyleSheet.create({
  flexOne: { flex: 1 },
  healthWrap: {
    paddingHorizontal: 14,
    paddingTop: 10
  },
  tabsBar: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    paddingHorizontal: 14,
    paddingVertical: 10,
    borderBottomWidth: 1
  },
  tabChip: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: 999,
    paddingVertical: 8,
    paddingHorizontal: 8
  },
  tabText: {
    fontFamily: FONT_FAMILY.bold
  },
  scrollContent: {
    padding: 16,
    gap: 12
  },
  loadingWrap: {
    paddingVertical: 40,
    alignItems: 'center',
    gap: 8
  },
  loadingText: {
    fontFamily: FONT_FAMILY.medium,
    fontSize: 13
  },
  card: {
    borderRadius: 16,
    borderWidth: 1,
    padding: 14,
    gap: 10
  },
  cardTopRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10
  },
  cardTitle: {
    fontFamily: FONT_FAMILY.bold,
    fontWeight: '700'
  },
  cardSub: {
    marginTop: 2,
    fontFamily: FONT_FAMILY.regular
  },
  timeText: {
    fontFamily: FONT_FAMILY.medium
  },
  actionRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8
  },
  secondaryBtn: {
    minHeight: 38,
    borderRadius: 10,
    borderWidth: 1,
    paddingHorizontal: 12,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5
  },
  secondaryBtnText: {
    fontFamily: FONT_FAMILY.semibold,
    fontSize: 12.5
  },
  primaryBtn: {
    flex: 1,
    minHeight: 38,
    borderRadius: 10,
    backgroundColor: DESIGN_TOKENS.primary,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6
  },
  primaryBtnText: {
    color: '#FFFFFF',
    fontFamily: FONT_FAMILY.bold,
    fontSize: 12.5
  },
  ruleIconBox: {
    width: 34,
    height: 34,
    borderRadius: 10,
    alignItems: 'center',
    justifyContent: 'center'
  },
  statusBadge: {
    borderRadius: 999,
    paddingHorizontal: 8,
    paddingVertical: 3
  },
  statusBadgeText: {
    fontFamily: FONT_FAMILY.bold,
    fontSize: 10.5
  },
  toggleRuleBtn: {
    alignSelf: 'flex-start',
    minHeight: 32,
    borderRadius: 9,
    borderWidth: 1,
    paddingHorizontal: 12,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5
  },
  toggleRuleText: {
    fontFamily: FONT_FAMILY.bold,
    fontSize: 12
  },
  historyFooter: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between'
  },
  extLinkBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 3
  },
  extLinkText: {
    fontFamily: FONT_FAMILY.bold,
    fontSize: 12,
    color: DESIGN_TOKENS.primary
  }
});
