import type { NativeStackScreenProps } from '@react-navigation/native-stack';
import {
  useMutation,
  useQuery,
  useQueryClient
} from '@tanstack/react-query';
import {
  ChevronDown,
  ChevronUp,
  CreditCard,
  Receipt,
  ShieldCheck
} from 'lucide-react-native';
import React, { useEffect, useState } from 'react';
import {
  StyleSheet,
  Text,
  TouchableOpacity,
  View
} from 'react-native';
import { AppHeader } from '../../components/layout/AppHeader';
import { ScreenWrapper } from '../../components/layout/ScreenWrapper';
import {
  SETTINGS_BLUE,
  SettingsDivider,
  SettingsGroupCard,
  SettingsSectionLabel
} from '../../components/settings/SettingsPrimitives';
import { PlanCard } from '../../components/subscription/PlanCard';
import { Badge, type BadgeTone } from '../../components/ui/Badge';
import { Button } from '../../components/ui/Button';
import { EmptyState } from '../../components/ui/EmptyState';
import { HeaderRefreshButton } from '../../components/ui/HeaderRefreshButton';
import { openCheckoutBrowser } from '../../native/checkoutBrowser';
import { errorPulse, lightTap, successPulse } from '../../native/haptics';
import type { AppStackParamList } from '../../navigation/navigationTypes';
import { subscriptionService } from '../../services/subscriptionService';
import { tenantService } from '../../services/tenantService';
import { useTenantStore } from '../../store/tenantStore';
import { useToastStore } from '../../store/toastStore';
import { useResponsiveScale } from '../../theme/responsive';
import { FONT_FAMILY } from '../../theme/typography';
import { useAppTheme } from '../../theme/useAppTheme';
import type { SubscriptionPlan } from '../../types/subscription.types';
import type { PlanStatus } from '../../types/tenant.types';
import { formatPaiseToInr } from '../../utils/currency';
import { formatShortDate } from '../../utils/date';

type Props = NativeStackScreenProps<AppStackParamList, 'SubscriptionPlans'>;

function planStatusTone(status: PlanStatus): BadgeTone {
  if (status === 'ACTIVE') {
    return 'success';
  }
  if (status === 'TRIAL') {
    return 'warning';
  }
  return 'danger';
}

function orderStatusTone(status: string): BadgeTone {
  if (status === 'PAID') {
    return 'success';
  }
  if (status === 'CREATED') {
    return 'warning';
  }
  return 'danger';
}

function UsageBarRow({
  label,
  unit,
  used,
  limit
}: {
  label: string;
  unit: string;
  used: number;
  limit: number;
}): React.JSX.Element {
  const { colors, isDark } = useAppTheme();
  const { rf } = useResponsiveScale();
  const pct = limit > 0 ? Math.min(100, Math.round((used / limit) * 100)) : 0;
  const fillColor =
    pct >= 95 ? '#DC2626' : pct >= 80 ? '#D97706' : SETTINGS_BLUE;

  return (
    <View style={styles.usageRow}>
      <View style={styles.usageLabelRow}>
        <Text style={[styles.usageLabel, { fontSize: rf(13.5), color: colors.textPrimary }]}>
          {label}
        </Text>
        <Text
          style={[
            styles.usageNumbers,
            { fontSize: rf(12.5), color: colors.textSecondary }
          ]}
        >
          {used.toLocaleString('en-IN')} of {limit.toLocaleString('en-IN')} {unit} used
        </Text>
      </View>
      <View
        style={[
          styles.progressTrack,
          { backgroundColor: isDark ? '#18181B' : '#F1F5F9' }
        ]}
      >
        <View
          style={[
            styles.progressFill,
            { width: `${pct}%`, backgroundColor: fillColor }
          ]}
        />
      </View>
    </View>
  );
}

function PlanSkeletonCard(): React.JSX.Element {
  const { isDark } = useAppTheme();
  const blockBg = isDark ? '#27272A' : '#E2E8F0';
  const softBg = isDark ? '#18181B' : '#F1F5F9';

  return (
    <SettingsGroupCard style={styles.skeletonCard}>
      <View style={[styles.skeletonTitle, { backgroundColor: blockBg }]} />
      <View style={[styles.skeletonSub, { backgroundColor: softBg }]} />
      <View style={[styles.skeletonPriceBox, { backgroundColor: softBg }]} />
      <View style={[styles.skeletonBtn, { backgroundColor: blockBg }]} />
    </SettingsGroupCard>
  );
}

export function SubscriptionPlansScreen({
  navigation,
  route
}: Props): React.JSX.Element {
  const queryClient = useQueryClient();
  const activeTenantId = useTenantStore((s) => s.activeTenantId);
  const planLocked = useTenantStore((s) => s.planLocked);
  const setPlanLocked = useTenantStore((s) => s.setPlanLocked);
  const setTenants = useTenantStore((s) => s.setTenants);
  const showToast = useToastStore((s) => s.showToast);
  const { colors, isDark } = useAppTheme();
  const { rf } = useResponsiveScale();

  const [payingPlanId, setPayingPlanId] = useState<string | null>(null);
  const [historyOpen, setHistoryOpen] = useState(false);
  const handledCallbackRef = React.useRef<string | null>(null);

  const plansQuery = useQuery({
    queryKey: ['plans-active'],
    queryFn: () => subscriptionService.getActivePlans(),
    retry: 1
  });

  const currentQuery = useQuery({
    queryKey: ['subscription', activeTenantId],
    queryFn: () => subscriptionService.getCurrentSubscription(),
    enabled: Boolean(activeTenantId),
    retry: 1
  });

  const syncAfterActivation = async (): Promise<void> => {
    setPlanLocked(false);
    await Promise.all([
      queryClient.invalidateQueries({ queryKey: ['subscription'] }),
      queryClient.invalidateQueries({ queryKey: ['dashboard-summary'] }),
      queryClient.invalidateQueries({ queryKey: ['tenants'] })
    ]);
    try {
      const latestTenants = await tenantService.getMyTenants();
      setTenants(latestTenants, activeTenantId);
    } catch {
      return;
    }
  };

  useEffect(() => {
    const callbackKey = `${route.params?.orderId ?? ''}:${route.params?.status ?? ''}`;
    if (
      route.params?.status === 'paid' &&
      handledCallbackRef.current !== callbackKey
    ) {
      handledCallbackRef.current = callbackKey;
      successPulse();
      showToast({ type: 'success', message: 'Plan Activated!' });
      setPlanLocked(false);
      void queryClient.invalidateQueries({ queryKey: ['subscription'] });
      void queryClient.invalidateQueries({ queryKey: ['dashboard-summary'] });
      void queryClient.invalidateQueries({ queryKey: ['tenants'] });
      void tenantService
        .getMyTenants()
        .then((latest) => setTenants(latest, activeTenantId))
        .catch(() => undefined);
    }
  }, [
    route.params?.orderId,
    route.params?.status,
    activeTenantId,
    queryClient,
    setPlanLocked,
    setTenants,
    showToast
  ]);

  const checkoutMutation = useMutation({
    mutationFn: (planId: string) =>
      subscriptionService.createCheckout({ planId }),
    onSuccess: async (session) => {
      try {
        const browserResult = await openCheckoutBrowser(session.checkoutUrl);
        if (browserResult.status === 'paid') {
          await syncAfterActivation();
          successPulse();
          showToast({ type: 'success', message: 'Plan Activated!' });
        } else if (browserResult.status === 'cancelled') {
          await queryClient.invalidateQueries({
            queryKey: ['subscription', activeTenantId]
          });
          showToast({ type: 'info', message: 'Payment cancelled' });
        } else {
          errorPulse();
          showToast({
            type: 'error',
            message: 'Payment did not complete. Please retry.'
          });
        }
      } finally {
        setPayingPlanId(null);
      }
    },
    onError: (error: Error) => {
      setPayingPlanId(null);
      errorPulse();
      showToast({ type: 'error', message: error.message });
    }
  });

  const handleSelectPlan = (plan: SubscriptionPlan): void => {
    lightTap();
    setPayingPlanId(plan.id);
    checkoutMutation.mutate(plan.id);
  };

  const handleRefresh = (): void => {
    void Promise.all([plansQuery.refetch(), currentQuery.refetch()]);
  };

  const current = currentQuery.data;
  const plans = plansQuery.data ?? [];
  const orders = current?.recentOrders ?? [];

  return (
    <ScreenWrapper
      edges={['top', 'bottom']}
      scrollable
      header={
        <AppHeader
          variant="contextual"
          title={planLocked ? 'Renew Plan' : 'Plan & Billing'}
          onBack={planLocked ? undefined : () => navigation.goBack()}
          rightAction={
            <HeaderRefreshButton
              isRefreshing={plansQuery.isFetching || currentQuery.isFetching}
              onPress={handleRefresh}
              accessibilityLabel="Refresh subscription plans"
            />
          }
        />
      }
      contentContainerStyle={styles.scrollContent}
    >
      {currentQuery.isLoading ? (
        <View>
          <SettingsSectionLabel label="Current Plan" />
          <PlanSkeletonCard />
        </View>
      ) : currentQuery.isError ? (
        <SettingsGroupCard style={styles.errorCard}>
          <Text
            style={[
              styles.errorTitle,
              { fontSize: rf(15), color: colors.textPrimary }
            ]}
          >
            Unable to load plan details
          </Text>
          <Text style={[styles.errorSub, { fontSize: rf(13) }]}>
            Check your connection and try again.
          </Text>
          <Button
            label="Retry"
            onPress={() => void currentQuery.refetch()}
            style={styles.retryBtn}
          />
        </SettingsGroupCard>
      ) : current ? (
        <View>
          <SettingsSectionLabel label="Current Plan" />
          <SettingsGroupCard style={styles.currentCard}>
            <View style={styles.currentTopRow}>
              <View style={styles.currentPlanLeft}>
                <ShieldCheck
                  size={20}
                  strokeWidth={2.1}
                  color={isDark ? '#60A5FA' : SETTINGS_BLUE}
                />
                <Text
                  numberOfLines={1}
                  style={[
                    styles.currentPlanName,
                    { fontSize: rf(16), color: colors.textPrimary }
                  ]}
                >
                  {current.currentPlan?.name ?? 'Trial Plan'}
                </Text>
              </View>
              <Badge
                label={current.planStatus}
                tone={planStatusTone(current.planStatus)}
              />
            </View>

            <Text style={[styles.expiryText, { fontSize: rf(12.5) }]}>
              {current.planExpiresAt
                ? `Valid until ${formatShortDate(current.planExpiresAt)}`
                : 'Active workspace plan'}
            </Text>

            <SettingsDivider />

            <View style={styles.barsList}>
              <UsageBarRow
                label="New Leads Found"
                unit="leads"
                used={current.currentUsage.leadScrapesUsed}
                limit={current.quota?.monthlyLeadScrapeLimit ?? 500}
              />
              <UsageBarRow
                label="AI Customer Replies"
                unit="replies"
                used={current.currentUsage.aiRepliesUsed}
                limit={current.quota?.monthlyAiReplyLimit ?? 1000}
              />
              <UsageBarRow
                label="Invoices Created"
                unit="invoices"
                used={current.currentUsage.voiceBillsUsed}
                limit={current.quota?.monthlyVoiceBillLimit ?? 100}
              />
              <UsageBarRow
                label="Payment Reminders"
                unit="reminders"
                used={current.currentUsage.smsSentUsed}
                limit={current.quota?.monthlySmsLimit ?? 200}
              />
            </View>

            <View
              style={[
                styles.limitNoticeBox,
                {
                  backgroundColor: isDark ? '#18181B' : '#F8FAFC',
                  borderColor: isDark ? '#27272A' : '#E2E8F0'
                }
              ]}
            >
              <Text
                style={[
                  styles.limitNoticeText,
                  { fontSize: rf(12.5), color: colors.textSecondary }
                ]}
              >
                What happens at your limit: When a monthly count is reached, automatic AI replies and reminders pause until your renewal date or plan upgrade. Existing chats and invoices remain safe.
              </Text>
            </View>
          </SettingsGroupCard>
        </View>
      ) : null}

      <View>
        <SettingsSectionLabel label="Available Plans" />

        {plansQuery.isLoading ? (
          <View style={styles.cardsStack}>
            <PlanSkeletonCard />
            <PlanSkeletonCard />
          </View>
        ) : plansQuery.isError ? (
          <SettingsGroupCard style={styles.errorCard}>
            <Text
              style={[
                styles.errorTitle,
                { fontSize: rf(15), color: colors.textPrimary }
              ]}
            >
              Couldn't load available plans
            </Text>
            <Text style={[styles.errorSub, { fontSize: rf(13) }]}>
              Tap below to retry loading plan options.
            </Text>
            <Button
              label="Retry"
              onPress={() => void plansQuery.refetch()}
              style={styles.retryBtn}
            />
          </SettingsGroupCard>
        ) : plans.length === 0 ? (
          <EmptyState
            card
            icon={<CreditCard size={26} color={SETTINGS_BLUE} />}
            title="No plans available right now"
            description="Please refresh in a moment to view available plans."
            actionLabel="Refresh Plans"
            onAction={() => void plansQuery.refetch()}
          />
        ) : (
          <View style={styles.cardsStack}>
            {plans.map((plan) => (
              <PlanCard
                key={plan.id}
                plan={plan}
                isCurrentPlan={current?.currentPlan?.id === plan.id}
                loading={payingPlanId === plan.id && checkoutMutation.isPending}
                disabled={
                  checkoutMutation.isPending && payingPlanId !== plan.id
                }
                onSelect={handleSelectPlan}
              />
            ))}
          </View>
        )}
      </View>

      <View>
        <SettingsSectionLabel label="Billing" />
        <SettingsGroupCard>
          <TouchableOpacity
            onPress={() => {
              lightTap();
              setHistoryOpen((prev) => !prev);
            }}
            activeOpacity={0.76}
            style={styles.historyToggleRow}
            accessibilityRole="button"
          >
            <View style={styles.historyLeft}>
              <Receipt size={18} color={colors.textSecondary} />
              <Text
                style={[
                  styles.historyTitle,
                  { fontSize: rf(15), color: colors.textPrimary }
                ]}
              >
                Payment History ({orders.length})
              </Text>
            </View>
            {historyOpen ? (
              <ChevronUp size={18} color={colors.textSecondary} />
            ) : (
              <ChevronDown size={18} color={colors.textSecondary} />
            )}
          </TouchableOpacity>

          {historyOpen ? (
            <>
              <SettingsDivider />
              {orders.length === 0 ? (
                <View style={styles.emptyHistoryBox}>
                  <Text style={[styles.emptyHistoryText, { fontSize: rf(13) }]}>
                    No plan payments recorded yet.
                  </Text>
                </View>
              ) : (
                <View>
                  {orders.map((order, idx) => (
                    <React.Fragment key={order.id}>
                      {idx > 0 ? <SettingsDivider /> : null}
                      <View style={styles.orderRow}>
                        <View style={styles.orderLeft}>
                          <Text
                            numberOfLines={1}
                            style={[
                              styles.orderTitle,
                              { fontSize: rf(14), color: colors.textPrimary }
                            ]}
                          >
                            {order.plan?.name ?? 'Plan Upgrade'}
                          </Text>
                          <Text style={[styles.orderDate, { fontSize: rf(12) }]}>
                            {formatShortDate(order.paidAt ?? order.createdAt)}
                          </Text>
                        </View>
                        <View style={styles.orderRight}>
                          <Text
                            style={[
                              styles.orderAmount,
                              { fontSize: rf(13.5), color: colors.textPrimary }
                            ]}
                          >
                            {formatPaiseToInr(order.amountPaise)}
                          </Text>
                          <Badge
                            label={order.status}
                            tone={orderStatusTone(order.status)}
                          />
                        </View>
                      </View>
                    </React.Fragment>
                  ))}
                </View>
              )}
            </>
          ) : null}
        </SettingsGroupCard>
      </View>
    </ScreenWrapper>
  );
}

const styles = StyleSheet.create({
  scrollContent: {
    gap: 18,
    paddingBottom: 28
  },
  currentCard: {
    padding: 16,
    gap: 12
  },
  currentTopRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 10
  },
  currentPlanLeft: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8
  },
  currentPlanName: {
    flex: 1,
    fontFamily: FONT_FAMILY.bold
  },
  expiryText: {
    fontFamily: FONT_FAMILY.regular,
    color: '#64748B'
  },
  barsList: {
    gap: 12,
    paddingTop: 2
  },
  usageRow: {
    gap: 6
  },
  usageLabelRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 8
  },
  usageLabel: {
    fontFamily: FONT_FAMILY.regular,
    color: '#64748B'
  },
  usageNumbers: {
    fontFamily: FONT_FAMILY.semibold,
    fontVariant: ['tabular-nums']
  },
  limitNoticeBox: {
    marginTop: 12,
    borderRadius: 12,
    borderWidth: 1,
    paddingHorizontal: 12,
    paddingVertical: 10
  },
  limitNoticeText: {
    fontFamily: FONT_FAMILY.regular,
    lineHeight: 18
  },
  progressTrack: {
    height: 7,
    width: '100%',
    borderRadius: 999,
    overflow: 'hidden'
  },
  progressFill: {
    height: '100%',
    borderRadius: 999
  },
  cardsStack: {
    gap: 12
  },
  skeletonCard: {
    padding: 16,
    gap: 10
  },
  skeletonTitle: {
    width: '48%',
    height: 16,
    borderRadius: 8
  },
  skeletonSub: {
    width: '70%',
    height: 12,
    borderRadius: 6
  },
  skeletonPriceBox: {
    marginTop: 4,
    height: 50,
    borderRadius: 12
  },
  skeletonBtn: {
    marginTop: 6,
    height: 44,
    borderRadius: 999
  },
  errorCard: {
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
  },
  historyToggleRow: {
    minHeight: 52,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 14,
    paddingVertical: 12
  },
  historyLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10
  },
  historyTitle: {
    fontFamily: FONT_FAMILY.semibold
  },
  emptyHistoryBox: {
    paddingHorizontal: 14,
    paddingVertical: 16
  },
  emptyHistoryText: {
    fontFamily: FONT_FAMILY.regular,
    color: '#64748B'
  },
  orderRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 14,
    paddingVertical: 12,
    gap: 10
  },
  orderLeft: {
    flex: 1
  },
  orderTitle: {
    fontFamily: FONT_FAMILY.semibold
  },
  orderDate: {
    marginTop: 2,
    fontFamily: FONT_FAMILY.regular,
    color: '#64748B'
  },
  orderRight: {
    alignItems: 'flex-end',
    gap: 4,
    flexShrink: 0
  },
  orderAmount: {
    fontFamily: FONT_FAMILY.semibold,
    fontVariant: ['tabular-nums']
  }
});
