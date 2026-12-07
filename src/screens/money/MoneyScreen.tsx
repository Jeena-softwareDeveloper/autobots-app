import type { BottomTabScreenProps } from '@react-navigation/bottom-tabs';
import { type CompositeScreenProps, useNavigation } from '@react-navigation/native';
import type {
  NativeStackNavigationProp,
  NativeStackScreenProps
} from '@react-navigation/native-stack';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import {
  ArrowLeft,
  Clock,
  IndianRupee,
  Megaphone,
  Plus,
  TrendingUp,
  UserPlus
} from 'lucide-react-native';
import React, { useEffect, useState } from 'react';
import {
  ActivityIndicator,
  RefreshControl,
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View
} from 'react-native';
import { ScreenWrapper } from '../../components/layout/ScreenWrapper';
import { EmptyState } from '../../components/ui/EmptyState';
import { errorPulse, lightTap, successPulse } from '../../native/haptics';
import type {
  AppStackParamList,
  MainTabParamList,
  MoneySegment
} from '../../navigation/navigationTypes';
import { activitiesService } from '../../services/activitiesService';
import { billingService } from '../../services/billingService';
import { recoveryService } from '../../services/recoveryService';
import { tenantService } from '../../services/tenantService';
import { useTenantStore } from '../../store/tenantStore';
import { useToastStore } from '../../store/toastStore';
import { useResponsiveScale } from '../../theme/responsive';
import { CARD_ELEVATION, DESIGN_TOKENS } from '../../theme/tokens';
import { FONT_FAMILY } from '../../theme/typography';
import { useAppTheme } from '../../theme/useAppTheme';
import { formatPaiseToInr } from '../../utils/currency';
import { formatShortDate } from '../../utils/date';
import { VoiceBillingScreen } from '../billing/VoiceBillingScreen';
import { PaymentRecoveryScreen } from '../recovery/PaymentRecoveryScreen';

type MoneyScreenNavProps = CompositeScreenProps<
  BottomTabScreenProps<MainTabParamList, 'MoneyTab'>,
  NativeStackScreenProps<AppStackParamList>
>;

export interface MoneyScreenProps {
  embeddedHub?: boolean;
  route?: MoneyScreenNavProps['route'];
}

type MoneyViewMode = 'overview' | 'billing' | 'recovery';

export function MoneyScreen({
  embeddedHub = false,
  route
}: MoneyScreenProps = {}): React.JSX.Element {
  const appNav = useNavigation<NativeStackNavigationProp<AppStackParamList>>();
  const queryClient = useQueryClient();
  const activeTenantId = useTenantStore((s) => s.activeTenantId);
  const activeTenant = useTenantStore((s) => s.activeTenant);
  const showToast = useToastStore((s) => s.showToast);
  const { colors, isDark } = useAppTheme();
  const { rf } = useResponsiveScale();

  const segmentParam = route?.params?.segment;
  const [viewMode, setViewMode] = useState<MoneyViewMode>(
    segmentParam ?? 'overview'
  );
  const [remindingInvoiceId, setRemindingInvoiceId] = useState<string | null>(null);

  useEffect(() => {
    if (segmentParam) {
      setViewMode(segmentParam);
    }
  }, [segmentParam]);

  const dashboardQuery = useQuery({
    queryKey: ['dashboard-summary', activeTenantId],
    queryFn: () => tenantService.getDashboardSummary(),
    enabled: Boolean(activeTenantId),
    staleTime: 15000
  });

  const recoverySummaryQuery = useQuery({
    queryKey: ['recovery-summary', activeTenantId],
    queryFn: () => recoveryService.getSummary(),
    enabled: Boolean(activeTenantId),
    staleTime: 15000
  });

  const activitiesQuery = useQuery({
    queryKey: ['activities-live', activeTenantId, 'all'],
    queryFn: () => activitiesService.getLiveActivities('all'),
    enabled: Boolean(activeTenantId),
    staleTime: 15000
  });

  const recentInvoicesQuery = useQuery({
    queryKey: ['recent-invoices-overview', activeTenantId],
    queryFn: () => billingService.listInvoices({ limit: 6 }),
    enabled: Boolean(activeTenantId),
    staleTime: 15000
  });

  const remindMutation = useMutation({
    mutationFn: (invoiceId: string) =>
      recoveryService.createAndSendPaymentLink(invoiceId),
    onSuccess: (res) => {
      successPulse();
      setRemindingInvoiceId(null);
      void Promise.all([
        queryClient.invalidateQueries({
          queryKey: ['recent-invoices-overview', activeTenantId]
        }),
        queryClient.invalidateQueries({
          queryKey: ['recovery-dues', activeTenantId]
        }),
        queryClient.invalidateQueries({
          queryKey: ['recovery-summary', activeTenantId]
        })
      ]);
      showToast({
        type: 'success',
        message: `UPI reminder sent (${res.upiId})`
      });
    },
    onError: (error: Error) => {
      errorPulse();
      setRemindingInvoiceId(null);
      showToast({ type: 'error', message: error.message });
    }
  });

  const refreshAll = (): void => {
    void Promise.all([
      queryClient.invalidateQueries({
        queryKey: ['dashboard-summary', activeTenantId]
      }),
      queryClient.invalidateQueries({
        queryKey: ['recovery-summary', activeTenantId]
      }),
      queryClient.invalidateQueries({
        queryKey: ['activities-live', activeTenantId]
      }),
      queryClient.invalidateQueries({
        queryKey: ['recent-invoices-overview', activeTenantId]
      }),
      queryClient.invalidateQueries({
        queryKey: ['invoices', activeTenantId]
      }),
      queryClient.invalidateQueries({
        queryKey: ['recovery-dues', activeTenantId]
      })
    ]);
  };

  if (viewMode !== 'overview') {
    const segments: Array<{ key: MoneySegment; label: string }> = [
      { key: 'billing', label: 'GST Invoices' },
      { key: 'recovery', label: 'UPI Dues' }
    ];

    return (
      <ScreenWrapper edges={['top']} noPadding>
        <View
          style={[
            styles.subHeaderWrap,
            {
              backgroundColor: colors.surface,
              borderBottomColor: colors.border
            }
          ]}
        >
          <View style={styles.subTopBar}>
            <TouchableOpacity
              activeOpacity={0.78}
              onPress={() => {
                lightTap();
                setViewMode('overview');
              }}
              style={styles.backRowBtn}
              accessibilityRole="button"
              accessibilityLabel="Back to Business overview"
            >
              <ArrowLeft size={18} strokeWidth={2.2} color={colors.textPrimary} />
              <Text
                style={[
                  styles.subHeaderTitle,
                  { fontSize: rf(16), color: colors.textPrimary }
                ]}
              >
                Business &amp; Billing
              </Text>
            </TouchableOpacity>
          </View>

          <View
            style={[
              styles.segmentTrack,
              {
                backgroundColor: isDark ? '#18181B' : DESIGN_TOKENS.canvas,
                borderColor: colors.border
              }
            ]}
          >
            {segments.map((item) => {
              const active = viewMode === item.key;
              return (
                <TouchableOpacity
                  key={item.key}
                  activeOpacity={0.82}
                  onPress={() => {
                    lightTap();
                    setViewMode(item.key);
                  }}
                  style={[styles.segmentBtn, active && styles.segmentBtnActive]}
                  accessibilityRole="tab"
                  accessibilityState={{ selected: active }}
                >
                  <IndianRupee
                    size={13}
                    strokeWidth={2.2}
                    color={active ? '#FFFFFF' : colors.textSecondary}
                  />
                  <Text
                    numberOfLines={1}
                    style={[
                      styles.segmentLabel,
                      {
                        fontSize: rf(13),
                        color: active ? '#FFFFFF' : colors.textSecondary
                      }
                    ]}
                  >
                    {item.label}
                  </Text>
                </TouchableOpacity>
              );
            })}
          </View>
        </View>

        <View style={styles.flexOne}>
          {viewMode === 'billing' ? (
            <VoiceBillingScreen embedded />
          ) : (
            <PaymentRecoveryScreen embedded />
          )}
        </View>
      </ScreenWrapper>
    );
  }

  const businessName = activeTenant?.businessName?.trim() || 'Your Business';
  const businessSub = `${businessName} • ${
    activeTenant?.gstin ? 'GSTIN Verified' : 'UPI Active'
  }`;

  const todaySalesPaise =
    activitiesQuery.data?.pipeline.billedTodayPaise ??
    dashboardQuery.data?.collectedTodayPaise ??
    '0';
  const collectedTodayPaise =
    recoverySummaryQuery.data?.collectedTodayPaise ??
    dashboardQuery.data?.collectedTodayPaise ??
    '0';
  const pendingDuesPaise =
    dashboardQuery.data?.unpaidTotalPaise ??
    activitiesQuery.data?.pipeline.pendingDuesPaise ??
    '0';
  const unpaidCount =
    recoverySummaryQuery.data?.unpaidCount ??
    dashboardQuery.data?.unpaidInvoicesCount ??
    0;
  const metaConnected = activitiesQuery.data?.channels.metaConnected ?? false;
  const whatsappConnected =
    activitiesQuery.data?.channels.whatsappConnected ?? false;
  const totalLeads = dashboardQuery.data?.totalLeads ?? 0;
  const leadsToday = activitiesQuery.data?.pipeline.leadsTodayCount ?? 0;
  const recentInvoices = recentInvoicesQuery.data?.items ?? [];

  const isRefreshing =
    dashboardQuery.isRefetching ||
    recoverySummaryQuery.isRefetching ||
    activitiesQuery.isRefetching ||
    recentInvoicesQuery.isRefetching;

  const cardBg = isDark ? colors.surface : DESIGN_TOKENS.surface;
  const cardBorder = isDark ? colors.border : DESIGN_TOKENS.border;

  return (
    <ScreenWrapper edges={embeddedHub ? [] : ['top']} noPadding>
      <ScrollView
        style={[styles.flexOne, { backgroundColor: colors.canvas }]}
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
        refreshControl={
          <RefreshControl
            refreshing={isRefreshing}
            onRefresh={refreshAll}
            tintColor={DESIGN_TOKENS.primary}
            colors={[DESIGN_TOKENS.primary]}
          />
        }
      >
        <View style={styles.overviewHeader}>
          {!embeddedHub && appNav.canGoBack() ? (
            <TouchableOpacity
              activeOpacity={0.75}
              onPress={() => {
                lightTap();
                appNav.goBack();
              }}
              style={styles.overviewBackBtn}
              accessibilityRole="button"
              accessibilityLabel="Back"
            >
              <ArrowLeft size={19} strokeWidth={2.2} color={colors.textPrimary} />
            </TouchableOpacity>
          ) : null}
          <View style={styles.headerTextCol}>
            <Text
              numberOfLines={1}
              style={[
                styles.headerTitle,
                { fontSize: rf(20.5), color: colors.textPrimary }
              ]}
            >
              Business &amp; Billing
            </Text>
            <Text
              numberOfLines={1}
              style={[
                styles.headerSubtitle,
                { fontSize: rf(12.5), color: colors.textMuted }
              ]}
            >
              {businessSub}
            </Text>
          </View>

          <TouchableOpacity
            activeOpacity={0.82}
            onPress={() => {
              lightTap();
              setViewMode('billing');
            }}
            style={styles.newBillBtn}
            accessibilityRole="button"
            accessibilityLabel="Create New Bill"
          >
            <Plus size={15} strokeWidth={2.5} color="#FFFFFF" />
            <Text style={[styles.newBillBtnText, { fontSize: rf(13) }]}>
              New Bill
            </Text>
          </TouchableOpacity>
        </View>

        <View style={styles.bentoGrid}>
          <View style={styles.bentoRow}>
            <TouchableOpacity
              activeOpacity={0.82}
              onPress={() => {
                lightTap();
                setViewMode('billing');
              }}
              style={[
                styles.bentoCard,
                !isDark && CARD_ELEVATION,
                { backgroundColor: cardBg, borderColor: cardBorder }
              ]}
              accessibilityRole="button"
            >
              <View style={styles.bentoTopRow}>
                <Text
                  numberOfLines={1}
                  style={[
                    styles.bentoLabel,
                    { fontSize: rf(12.5), color: colors.textMuted }
                  ]}
                >
                  Today&apos;s Sales
                </Text>
                <TrendingUp
                  size={16}
                  strokeWidth={2.2}
                  color={DESIGN_TOKENS.statusActiveDot}
                />
              </View>
              <Text
                numberOfLines={1}
                style={[
                  styles.bentoValue,
                  styles.tabularNums,
                  { fontSize: rf(21), color: colors.textPrimary }
                ]}
              >
                {formatPaiseToInr(todaySalesPaise)}
              </Text>
              <Text
                numberOfLines={1}
                style={[
                  styles.bentoTrendGreen,
                  styles.tabularNums,
                  { fontSize: rf(11.5) }
                ]}
              >
                {formatPaiseToInr(collectedTodayPaise)} collected today
              </Text>
            </TouchableOpacity>

            <TouchableOpacity
              activeOpacity={0.82}
              onPress={() => {
                lightTap();
                if (metaConnected) {
                  appNav.navigate('BotActivityDetail', {
                    channel: 'meta_ads',
                    title: 'Meta Ads Activity'
                  });
                } else {
                  appNav.navigate('Apps', {
                    focusAppKey: 'meta_ads',
                    autoConnect: true
                  });
                }
              }}
              style={[
                styles.bentoCard,
                !isDark && CARD_ELEVATION,
                { backgroundColor: cardBg, borderColor: cardBorder }
              ]}
              accessibilityRole="button"
            >
              <View style={styles.bentoTopRow}>
                <Text
                  numberOfLines={1}
                  style={[
                    styles.bentoLabel,
                    { fontSize: rf(12.5), color: colors.textMuted }
                  ]}
                >
                  Meta Ad Balance
                </Text>
                <Megaphone
                  size={16}
                  strokeWidth={2.2}
                  color={DESIGN_TOKENS.primary}
                />
              </View>
              <Text
                numberOfLines={1}
                style={[
                  styles.bentoValue,
                  styles.tabularNums,
                  {
                    fontSize: rf(metaConnected ? 18 : 16.5),
                    color: metaConnected
                      ? colors.textPrimary
                      : DESIGN_TOKENS.primary
                  }
                ]}
              >
                {metaConnected ? 'Connected' : 'Setup Meta'}
              </Text>
              <Text
                numberOfLines={1}
                style={[
                  styles.bentoMeta,
                  { fontSize: rf(11.5), color: colors.textMuted }
                ]}
              >
                {metaConnected ? 'View live ad spend' : 'Link Meta Ad Account'}
              </Text>
            </TouchableOpacity>
          </View>

          <View style={styles.bentoRow}>
            <TouchableOpacity
              activeOpacity={0.82}
              onPress={() => {
                lightTap();
                setViewMode('recovery');
              }}
              style={[
                styles.bentoCard,
                !isDark && CARD_ELEVATION,
                { backgroundColor: cardBg, borderColor: cardBorder }
              ]}
              accessibilityRole="button"
            >
              <View style={styles.bentoTopRow}>
                <Text
                  numberOfLines={1}
                  style={[
                    styles.bentoLabel,
                    { fontSize: rf(12.5), color: colors.textMuted }
                  ]}
                >
                  Pending UPI Dues
                </Text>
                <Clock
                  size={16}
                  strokeWidth={2.2}
                  color={DESIGN_TOKENS.statusPendingDot}
                />
              </View>
              <Text
                numberOfLines={1}
                style={[
                  styles.bentoValue,
                  styles.tabularNums,
                  { fontSize: rf(21), color: colors.textPrimary }
                ]}
              >
                {formatPaiseToInr(pendingDuesPaise)}
              </Text>
              <Text
                numberOfLines={1}
                style={[styles.bentoTrendAmber, { fontSize: rf(11.5) }]}
              >
                {unpaidCount} {unpaidCount === 1 ? 'link' : 'links'} awaiting
              </Text>
            </TouchableOpacity>

            <TouchableOpacity
              activeOpacity={0.82}
              onPress={() => {
                lightTap();
                appNav.navigate('MainTabs', {
                  screen: 'CustomersTab',
                  params: { segment: 'leads' }
                });
              }}
              style={[
                styles.bentoCard,
                !isDark && CARD_ELEVATION,
                { backgroundColor: cardBg, borderColor: cardBorder }
              ]}
              accessibilityRole="button"
            >
              <View style={styles.bentoTopRow}>
                <Text
                  numberOfLines={1}
                  style={[
                    styles.bentoLabel,
                    { fontSize: rf(12.5), color: colors.textMuted }
                  ]}
                >
                  Leads Captured
                </Text>
                <UserPlus
                  size={16}
                  strokeWidth={2.2}
                  color={DESIGN_TOKENS.primary}
                />
              </View>
              <Text
                numberOfLines={1}
                style={[
                  styles.bentoValue,
                  styles.tabularNums,
                  { fontSize: rf(21), color: colors.textPrimary }
                ]}
              >
                {totalLeads.toLocaleString('en-IN')}
              </Text>
              <Text
                numberOfLines={1}
                style={[
                  styles.bentoMeta,
                  { fontSize: rf(11.5), color: colors.textMuted }
                ]}
              >
                {whatsappConnected
                  ? `${leadsToday} via WhatsApp today`
                  : `+${leadsToday} captured today`}
              </Text>
            </TouchableOpacity>
          </View>
        </View>

        <View style={styles.sectionHeaderRow}>
          <Text
            style={[
              styles.sectionTitle,
              { fontSize: rf(16), color: colors.textPrimary }
            ]}
          >
            Recent GST Invoices &amp; UPI Links
          </Text>
          <TouchableOpacity
            activeOpacity={0.78}
            onPress={() => {
              lightTap();
              setViewMode('recovery');
            }}
            accessibilityRole="button"
          >
            <Text style={[styles.viewAllText, { fontSize: rf(13) }]}>
              View All
            </Text>
          </TouchableOpacity>
        </View>

        {recentInvoicesQuery.isLoading ? (
          <View
            style={[
              styles.invoicesCard,
              !isDark && CARD_ELEVATION,
              { backgroundColor: cardBg, borderColor: cardBorder }
            ]}
          >
            <View style={styles.loadingCardBody}>
              <ActivityIndicator size="small" color={DESIGN_TOKENS.primary} />
              <Text style={[styles.bentoMeta, { fontSize: rf(13), color: colors.textMuted }]}>
                Loading GST invoices &amp; UPI links...
              </Text>
            </View>
          </View>
        ) : recentInvoices.length === 0 ? (
          <EmptyState
            card
            icon={<IndianRupee size={24} strokeWidth={2} color={DESIGN_TOKENS.primary} />}
            title="No GST invoices yet"
            description="Tap + New Bill above to speak or enter a GST bill with instant UPI link."
            actionLabel="Create First Bill"
            onAction={() => setViewMode('billing')}
          />
        ) : (
          <View
            style={[
              styles.invoicesCard,
              !isDark && CARD_ELEVATION,
              { backgroundColor: cardBg, borderColor: cardBorder }
            ]}
          >
            {recentInvoices.map((inv, idx) => {
              const isPaid = inv.status === 'PAID';
              const isCancelled = inv.status === 'CANCELLED';
              const isReminding = remindingInvoiceId === inv.id;

              return (
                <TouchableOpacity
                  key={inv.id}
                  activeOpacity={0.82}
                  onPress={() => {
                    lightTap();
                    appNav.navigate('InvoiceDetail', { invoiceId: inv.id });
                  }}
                  style={[
                    styles.invoiceRow,
                    idx < recentInvoices.length - 1 && {
                      borderBottomWidth: StyleSheet.hairlineWidth,
                      borderBottomColor: colors.border
                    }
                  ]}
                  accessibilityRole="button"
                >
                  <View style={styles.invoiceLeftCol}>
                    <Text
                      numberOfLines={1}
                      style={[
                        styles.invoiceCustomer,
                        { fontSize: rf(14.5), color: colors.textPrimary }
                      ]}
                    >
                      {inv.lead.contactName}
                    </Text>
                    <Text
                      numberOfLines={1}
                      style={[
                        styles.invoiceMeta,
                        { fontSize: rf(12), color: colors.textMuted }
                      ]}
                    >
                      {inv.invoiceNumber} • {formatShortDate(inv.createdAt)}
                    </Text>
                  </View>

                  <View style={styles.invoiceRightWrap}>
                    <View style={styles.invoiceAmountCol}>
                      <Text
                        style={[
                          styles.invoiceAmount,
                          styles.tabularNums,
                          { fontSize: rf(14.5), color: colors.textPrimary }
                        ]}
                      >
                        {formatPaiseToInr(inv.totalPaise)}
                      </Text>
                      <View
                        style={[
                          styles.statusPill,
                          {
                            backgroundColor: isPaid
                              ? isDark
                                ? '#052E16'
                                : DESIGN_TOKENS.statusActiveBg
                              : isCancelled
                                ? isDark
                                  ? '#27272A'
                                  : DESIGN_TOKENS.canvas
                                : isDark
                                  ? '#451A03'
                                  : DESIGN_TOKENS.statusPendingBg
                          }
                        ]}
                      >
                        <Text
                          style={[
                            styles.statusPillText,
                            {
                              fontSize: rf(10.5),
                              color: isPaid
                                ? isDark
                                  ? '#4ADE80'
                                  : DESIGN_TOKENS.statusActiveText
                                : isCancelled
                                  ? colors.textMuted
                                  : isDark
                                    ? '#FBBF24'
                                    : DESIGN_TOKENS.statusPendingText
                            }
                          ]}
                        >
                          {isPaid
                            ? 'PAID'
                            : isCancelled
                              ? 'CANCELLED'
                              : inv.status === 'OVERDUE'
                                ? 'OVERDUE'
                                : 'UPI SENT'}
                        </Text>
                      </View>
                    </View>

                    {!isPaid && !isCancelled ? (
                      <TouchableOpacity
                        activeOpacity={0.78}
                        disabled={isReminding}
                        onPress={(e) => {
                          e.stopPropagation();
                          lightTap();
                          setRemindingInvoiceId(inv.id);
                          remindMutation.mutate(inv.id);
                        }}
                        style={[
                          styles.remindBtn,
                          {
                            backgroundColor: colors.surface,
                            borderColor: colors.border
                          }
                        ]}
                        accessibilityRole="button"
                        accessibilityLabel={`Send UPI reminder to ${inv.lead.contactName}`}
                      >
                        {isReminding ? (
                          <ActivityIndicator
                            size="small"
                            color={DESIGN_TOKENS.primary}
                          />
                        ) : (
                          <Text
                            style={[
                              styles.remindBtnText,
                              { fontSize: rf(12), color: colors.textPrimary }
                            ]}
                          >
                            Remind
                          </Text>
                        )}
                      </TouchableOpacity>
                    ) : null}
                  </View>
                </TouchableOpacity>
              );
            })}
          </View>
        )}
      </ScrollView>
    </ScreenWrapper>
  );
}

const styles = StyleSheet.create({
  flexOne: {
    flex: 1
  },
  subHeaderWrap: {
    paddingHorizontal: 14,
    paddingTop: 10,
    paddingBottom: 10,
    borderBottomWidth: 1,
    gap: 10
  },
  subTopBar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between'
  },
  backRowBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    minHeight: 36
  },
  subHeaderTitle: {
    fontFamily: FONT_FAMILY.bold
  },
  segmentTrack: {
    flexDirection: 'row',
    borderRadius: 12,
    borderWidth: 1,
    padding: 3,
    gap: 4
  },
  segmentBtn: {
    flex: 1,
    minHeight: 38,
    borderRadius: 9,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 5,
    paddingHorizontal: 10
  },
  segmentBtnActive: {
    backgroundColor: DESIGN_TOKENS.primary
  },
  segmentLabel: {
    fontFamily: FONT_FAMILY.semibold
  },
  scrollContent: {
    paddingHorizontal: 16,
    paddingTop: 14,
    paddingBottom: 28,
    gap: 14
  },
  overviewHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 10
  },
  overviewBackBtn: {
    width: 36,
    height: 36,
    borderRadius: 10,
    alignItems: 'center',
    justifyContent: 'center'
  },
  headerTextCol: {
    flex: 1,
    gap: 2
  },
  headerTitle: {
    fontFamily: FONT_FAMILY.bold,
    letterSpacing: -0.3
  },
  headerSubtitle: {
    fontFamily: FONT_FAMILY.regular
  },
  newBillBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    backgroundColor: DESIGN_TOKENS.primary,
    borderRadius: 999,
    paddingHorizontal: 14,
    paddingVertical: 9
  },
  newBillBtnText: {
    color: '#FFFFFF',
    fontFamily: FONT_FAMILY.bold
  },
  bentoGrid: {
    gap: 10
  },
  bentoRow: {
    flexDirection: 'row',
    gap: 10
  },
  bentoCard: {
    flex: 1,
    borderRadius: 16,
    borderWidth: 1,
    padding: 14,
    gap: 6
  },
  bentoTopRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 6
  },
  bentoLabel: {
    fontFamily: FONT_FAMILY.medium,
    flex: 1
  },
  bentoValue: {
    fontFamily: FONT_FAMILY.bold,
    marginTop: 2
  },
  bentoTrendGreen: {
    fontFamily: FONT_FAMILY.semibold,
    color: DESIGN_TOKENS.statusActiveText
  },
  bentoTrendAmber: {
    fontFamily: FONT_FAMILY.semibold,
    color: DESIGN_TOKENS.statusPendingText
  },
  bentoMeta: {
    fontFamily: FONT_FAMILY.medium
  },
  tabularNums: {
    fontVariant: ['tabular-nums']
  },
  sectionHeaderRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginTop: 4
  },
  sectionTitle: {
    fontFamily: FONT_FAMILY.bold
  },
  viewAllText: {
    color: DESIGN_TOKENS.primary,
    fontFamily: FONT_FAMILY.semibold
  },
  invoicesCard: {
    borderRadius: 16,
    borderWidth: 1,
    overflow: 'hidden'
  },
  loadingCardBody: {
    padding: 20,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 10
  },
  invoiceRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 14,
    paddingVertical: 13,
    gap: 10
  },
  invoiceLeftCol: {
    flex: 1,
    gap: 3
  },
  invoiceCustomer: {
    fontFamily: FONT_FAMILY.bold
  },
  invoiceMeta: {
    fontFamily: FONT_FAMILY.regular
  },
  invoiceRightWrap: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10
  },
  invoiceAmountCol: {
    alignItems: 'flex-end',
    gap: 4
  },
  invoiceAmount: {
    fontFamily: FONT_FAMILY.bold
  },
  statusPill: {
    borderRadius: 6,
    paddingHorizontal: 8,
    paddingVertical: 3
  },
  statusPillText: {
    fontFamily: FONT_FAMILY.bold
  },
  remindBtn: {
    borderRadius: 10,
    borderWidth: 1,
    paddingHorizontal: 12,
    paddingVertical: 8,
    minWidth: 68,
    alignItems: 'center',
    justifyContent: 'center'
  },
  remindBtnText: {
    fontFamily: FONT_FAMILY.bold
  }
});
