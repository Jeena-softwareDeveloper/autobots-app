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
import { RefreshControl, Text, TouchableOpacity, View } from 'react-native';
import { AppHeader } from '../../components/layout/AppHeader';
import { ScreenWrapper } from '../../components/layout/ScreenWrapper';
import { PlanCard } from '../../components/subscription/PlanCard';
import { Badge, type BadgeTone } from '../../components/ui/Badge';
import { Card } from '../../components/ui/Card';
import { EmptyState } from '../../components/ui/EmptyState';
import { Loader } from '../../components/ui/Loader';
import { COLORS } from '../../config/theme';
import { openCheckoutBrowser } from '../../native/checkoutBrowser';
import { errorPulse, lightTap, successPulse } from '../../native/haptics';
import type { AppStackParamList } from '../../navigation/navigationTypes';
import { subscriptionService } from '../../services/subscriptionService';
import { tenantService } from '../../services/tenantService';
import { useTenantStore } from '../../store/tenantStore';
import { useToastStore } from '../../store/toastStore';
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
  used,
  limit
}: {
  label: string;
  used: number;
  limit: number;
}): React.JSX.Element {
  const pct = limit > 0 ? Math.min(100, Math.round((used / limit) * 100)) : 0;
  const barColor =
    pct >= 95 ? 'bg-danger' : pct >= 80 ? 'bg-warning' : 'bg-primary';

  return (
    <View className="gap-1">
      <View className="flex-row items-center justify-between">
        <Text className="font-sans text-xs text-secondary">{label}</Text>
        <Text className="font-sans-semibold text-xs text-ink">
          {used.toLocaleString('en-IN')} / {limit.toLocaleString('en-IN')}
        </Text>
      </View>
      <View className="h-2 w-full overflow-hidden rounded-full bg-slate-100">
        <View className={`h-full rounded-full ${barColor}`} style={{ width: `${pct}%` }} />
      </View>
    </View>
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

  const [payingPlanId, setPayingPlanId] = useState<string | null>(null);
  const [historyOpen, setHistoryOpen] = useState(false);
  const handledCallbackRef = React.useRef<string | null>(null);

  const plansQuery = useQuery({
    queryKey: ['subscription-plans'],
    queryFn: () => subscriptionService.getActivePlans()
  });

  const currentQuery = useQuery({
    queryKey: ['subscription', activeTenantId],
    queryFn: () => subscriptionService.getCurrentSubscription(),
    enabled: Boolean(activeTenantId)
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
    void plansQuery.refetch();
    void currentQuery.refetch();
  };

  const current = currentQuery.data;
  const plans = plansQuery.data ?? [];
  const orders = current?.recentOrders ?? [];

  return (
    <ScreenWrapper
      edges={['top', 'bottom']}
      scrollable
      refreshControl={
        <RefreshControl
          refreshing={plansQuery.isRefetching || currentQuery.isRefetching}
          onRefresh={handleRefresh}
          tintColor={COLORS.primary}
        />
      }
      header={
        <AppHeader
          variant="contextual"
          title={planLocked ? 'Renew Subscription' : 'Subscription & Plans'}
          subtitle={
            planLocked
              ? 'Activate a plan to unlock your 4 Autobots'
              : 'Manage workspace plan & monthly bot quotas'
          }
          onBack={planLocked ? undefined : () => navigation.goBack()}
        />
      }
      contentClassName="gap-4"
    >
      {currentQuery.isLoading ? (
        <Loader label="Loading current subscription..." />
      ) : current ? (
        <Card className="gap-3">
          <View className="flex-row items-center justify-between">
            <View className="flex-row items-center gap-2">
              <ShieldCheck size={18} color={COLORS.primary} />
              <Text className="font-heading text-base text-ink">
                {current.currentPlan?.name ?? 'Trial Workspace Plan'}
              </Text>
            </View>
            <Badge
              label={current.planStatus}
              tone={planStatusTone(current.planStatus)}
            />
          </View>

          <Text className="font-sans text-xs text-secondary">
            {current.planExpiresAt
              ? `Valid until ${formatShortDate(current.planExpiresAt)}`
              : 'No expiry set'}
          </Text>

          <View className="mt-1 gap-2.5 border-t border-border pt-3">
            <UsageBarRow
              label="Lead Hunter Scrapes"
              used={current.currentUsage.leadScrapesUsed}
              limit={current.quota?.monthlyLeadScrapeLimit ?? 500}
            />
            <UsageBarRow
              label="AI Closer Replies"
              used={current.currentUsage.aiRepliesUsed}
              limit={current.quota?.monthlyAiReplyLimit ?? 1000}
            />
            <UsageBarRow
              label="Voice GST Invoices"
              used={current.currentUsage.voiceBillsUsed}
              limit={current.quota?.monthlyVoiceBillLimit ?? 100}
            />
            <UsageBarRow
              label="DLT SMS Reminders"
              used={current.currentUsage.smsSentUsed}
              limit={current.quota?.monthlySmsLimit ?? 200}
            />
          </View>
        </Card>
      ) : null}

      <View className="gap-3">
        <Text className="font-heading text-base text-ink">
          Choose a Subscription Plan
        </Text>

        {plansQuery.isLoading ? (
          <Loader label="Loading available plans..." />
        ) : plans.length === 0 ? (
          <EmptyState
            icon={<CreditCard size={28} color={COLORS.textMuted} />}
            title="No Plans Available"
            description="Platform plans are being configured. Please pull down to refresh."
          />
        ) : (
          plans.map((plan) => (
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
          ))
        )}
      </View>

      <Card className="gap-2.5">
        <TouchableOpacity
          onPress={() => {
            lightTap();
            setHistoryOpen((prev) => !prev);
          }}
          activeOpacity={0.75}
          className="min-h-[44px] flex-row items-center justify-between"
          accessibilityRole="button"
        >
          <View className="flex-row items-center gap-2">
            <Receipt size={18} color={COLORS.textSecondary} />
            <Text className="font-heading text-sm text-ink">
              Payment History ({orders.length})
            </Text>
          </View>
          {historyOpen ? (
            <ChevronUp size={18} color={COLORS.textSecondary} />
          ) : (
            <ChevronDown size={18} color={COLORS.textSecondary} />
          )}
        </TouchableOpacity>

        {historyOpen ? (
          orders.length === 0 ? (
            <Text className="py-2 font-sans text-xs text-muted">
              No subscription payment orders yet.
            </Text>
          ) : (
            <View className="gap-2 border-t border-border pt-2.5">
              {orders.map((order) => (
                <View
                  key={order.id}
                  className="flex-row items-center justify-between rounded-xl border border-border bg-canvas px-3 py-2.5"
                >
                  <View className="flex-1 pr-2">
                    <Text className="font-sans-semibold text-xs text-ink">
                      {order.plan?.name ?? 'Subscription'} ({order.provider})
                    </Text>
                    <Text className="mt-0.5 font-sans text-[11px] text-secondary">
                      {formatShortDate(order.paidAt ?? order.createdAt)}
                    </Text>
                  </View>
                  <View className="items-end gap-1">
                    <Text className="font-sans-semibold text-xs text-ink">
                      {formatPaiseToInr(order.amountPaise)}
                    </Text>
                    <Badge
                      label={order.status}
                      tone={orderStatusTone(order.status)}
                    />
                  </View>
                </View>
              ))}
            </View>
          )
        ) : null}
      </Card>
    </ScreenWrapper>
  );
}
