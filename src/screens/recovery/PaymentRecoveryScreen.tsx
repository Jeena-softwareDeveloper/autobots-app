import type { BottomTabScreenProps } from '@react-navigation/bottom-tabs';
import type { CompositeScreenProps } from '@react-navigation/native';
import type { NativeStackScreenProps } from '@react-navigation/native-stack';
import {
  useInfiniteQuery,
  useMutation,
  useQuery,
  useQueryClient
} from '@tanstack/react-query';
import { IndianRupee } from 'lucide-react-native';
import React, { useMemo, useState } from 'react';
import { FlatList, Pressable, RefreshControl, StyleSheet, Text, View } from 'react-native';
import { AppHeader } from '../../components/layout/AppHeader';
import { ScreenWrapper } from '../../components/layout/ScreenWrapper';
import { DueCard } from '../../components/recovery/DueCard';
import { RecoverySummaryStrip } from '../../components/recovery/RecoverySummaryStrip';
import { WorkspaceSwitcherSheet } from '../../components/settings/WorkspaceSwitcherSheet';
import { Button } from '../../components/ui/Button';
import { EmptyState } from '../../components/ui/EmptyState';
import { Loader } from '../../components/ui/Loader';
import { ModalSheet } from '../../components/ui/ModalSheet';
import { COLORS } from '../../config/theme';
import { errorPulse, lightTap, successPulse } from '../../native/haptics';
import type {
  AppStackParamList,
  MainTabParamList
} from '../../navigation/navigationTypes';
import { recoveryService } from '../../services/recoveryService';
import { useTenantStore } from '../../store/tenantStore';
import { useToastStore } from '../../store/toastStore';
import type { DueBucket, RecoveryDueItem } from '../../types/recovery.types';
import { formatPaiseToInr } from '../../utils/currency';

type Props = CompositeScreenProps<
  BottomTabScreenProps<MainTabParamList, 'RecoveryTab'>,
  NativeStackScreenProps<AppStackParamList>
>;

const BUCKET_OPTIONS: Array<{ key: DueBucket; label: string }> = [
  { key: 'all', label: 'All Dues' },
  { key: 'due_today', label: 'Due Today' },
  { key: 'overdue', label: 'Overdue' },
  { key: 'paid', label: 'Paid' }
];

export function PaymentRecoveryScreen({ navigation }: Props): React.JSX.Element {
  const queryClient = useQueryClient();
  const activeTenantId = useTenantStore((s) => s.activeTenantId);
  const showToast = useToastStore((s) => s.showToast);

  const [bucket, setBucket] = useState<DueBucket>('all');
  const [activeSendInvoiceId, setActiveSendInvoiceId] = useState<string | null>(null);
  const [confirmMarkPaidItem, setConfirmMarkPaidItem] =
    useState<RecoveryDueItem | null>(null);
  const [switcherOpen, setSwitcherOpen] = useState(false);

  const summaryQuery = useQuery({
    queryKey: ['recovery-summary', activeTenantId],
    queryFn: () => recoveryService.getSummary(),
    enabled: Boolean(activeTenantId)
  });

  const duesQuery = useInfiniteQuery({
    queryKey: ['recovery-dues', activeTenantId, bucket],
    queryFn: ({ pageParam }) =>
      recoveryService.listDues({
        cursor: pageParam,
        limit: 20,
        bucket
      }),
    initialPageParam: undefined as string | undefined,
    getNextPageParam: (lastPage) => lastPage.nextCursor ?? undefined,
    enabled: Boolean(activeTenantId)
  });

  const dues = useMemo(
    () => duesQuery.data?.pages.flatMap((p) => p.items) ?? [],
    [duesQuery.data]
  );

  const sendLinkMutation = useMutation({
    mutationFn: (invoiceId: string) =>
      recoveryService.createAndSendPaymentLink(invoiceId),
    onSuccess: () => {
      successPulse();
      setActiveSendInvoiceId(null);
      void queryClient.invalidateQueries({ queryKey: ['recovery-dues', activeTenantId] });
      showToast({
        type: 'success',
        message: 'UPI payment link queued via WhatsApp & SMS'
      });
    },
    onError: (error: Error) => {
      errorPulse();
      setActiveSendInvoiceId(null);
      showToast({ type: 'error', message: error.message });
    }
  });

  const markPaidMutation = useMutation({
    mutationFn: (invoiceId: string) => recoveryService.markInvoicePaid(invoiceId),
    onSuccess: () => {
      successPulse();
      setConfirmMarkPaidItem(null);
      void queryClient.invalidateQueries({ queryKey: ['recovery-dues', activeTenantId] });
      void queryClient.invalidateQueries({
        queryKey: ['recovery-summary', activeTenantId]
      });
      void queryClient.invalidateQueries({ queryKey: ['invoices', activeTenantId] });
      void queryClient.invalidateQueries({
        queryKey: ['dashboard-summary', activeTenantId]
      });
      showToast({ type: 'success', message: 'Payment marked as settled' });
    },
    onError: (error: Error) => {
      errorPulse();
      showToast({ type: 'error', message: error.message });
    }
  });

  const handleRefresh = (): void => {
    void summaryQuery.refetch();
    void duesQuery.refetch();
  };

  return (
    <ScreenWrapper
      edges={['top']}
      className="bg-surface"
      header={
        <AppHeader
          variant="workspace"
          onPressWorkspace={() => setSwitcherOpen(true)}
          onPressSettings={() => navigation.navigate('BotConfig')}
          onPressProfile={() => navigation.navigate('ProfileSettings')}
        />
      }
    >
      <View className="bg-surface">
        <RecoverySummaryStrip summary={summaryQuery.data} />

        <View
          style={{
            borderBottomWidth: StyleSheet.hairlineWidth,
            borderBottomColor: COLORS.border
          }}
          className="flex-row gap-2 px-4 py-2.5"
        >
          {BUCKET_OPTIONS.map((opt) => {
            const active = bucket === opt.key;
            return (
              <Pressable
                key={opt.key}
                onPress={() => {
                  lightTap();
                  setBucket(opt.key);
                }}
                android_ripple={{ color: 'rgba(0, 0, 0, 0.06)' }}
                style={({ pressed }) => (pressed ? { opacity: 0.72 } : undefined)}
                className={`min-h-[34px] flex-1 items-center justify-center rounded-full px-2 ${
                  active ? 'bg-primary-tint' : 'bg-canvas'
                }`}
                accessibilityRole="button"
              >
                <Text
                  numberOfLines={1}
                  style={{ fontSize: 12.5, fontWeight: active ? '600' : '500' }}
                  className={active ? 'text-primary' : 'text-secondary'}
                >
                  {opt.label}
                </Text>
              </Pressable>
            );
          })}
        </View>
      </View>

      {duesQuery.isLoading ? (
        <Loader label="Loading dues..." />
      ) : (
        <FlatList
          data={dues}
          keyExtractor={(item) => item.id}
          contentContainerClassName="flex-grow bg-surface pb-6"
          refreshControl={
            <RefreshControl
              refreshing={duesQuery.isRefetching}
              onRefresh={handleRefresh}
              tintColor={COLORS.primary}
            />
          }
          onEndReached={() => {
            if (duesQuery.hasNextPage && !duesQuery.isFetchingNextPage) {
              void duesQuery.fetchNextPage();
            }
          }}
          onEndReachedThreshold={0.4}
          renderItem={({ item }) => (
            <DueCard
              item={item}
              sendingLink={
                sendLinkMutation.isPending && activeSendInvoiceId === item.id
              }
              onPressCard={() =>
                navigation.navigate('InvoiceDetail', { invoiceId: item.id })
              }
              onPressSendLink={() => {
                setActiveSendInvoiceId(item.id);
                sendLinkMutation.mutate(item.id);
              }}
              onPressMarkPaid={() => setConfirmMarkPaidItem(item)}
            />
          )}
          ListEmptyComponent={
            <EmptyState
              icon={<IndianRupee size={26} color={COLORS.success} />}
              title="No invoices in this bucket"
              description="Pending and overdue customer payments will appear here automatically."
            />
          }
        />
      )}

      <ModalSheet
        visible={confirmMarkPaidItem !== null}
        title="Confirm Cash / UPI Payment"
        onClose={() => setConfirmMarkPaidItem(null)}
        footer={
          <View className="flex-row gap-2.5">
            <Button
              label="Cancel"
              variant="outline"
              onPress={() => setConfirmMarkPaidItem(null)}
              className="flex-1"
            />
            <Button
              label="Confirm Paid"
              variant="primary"
              loading={markPaidMutation.isPending}
              onPress={() => {
                if (confirmMarkPaidItem) {
                  markPaidMutation.mutate(confirmMarkPaidItem.id);
                }
              }}
              className="flex-1"
            />
          </View>
        }
      >
        {confirmMarkPaidItem ? (
          <Text className="font-sans text-sm leading-5 text-secondary">
            Mark invoice{' '}
            <Text className="font-sans-semibold text-ink">
              {confirmMarkPaidItem.invoiceNumber}
            </Text>{' '}
            from{' '}
            <Text className="font-sans-semibold text-ink">
              {confirmMarkPaidItem.lead.contactName}
            </Text>{' '}
            for{' '}
            <Text className="font-sans-semibold text-success">
              {formatPaiseToInr(confirmMarkPaidItem.totalPaise)}
            </Text>{' '}
            as fully settled?
          </Text>
        ) : null}
      </ModalSheet>

      <WorkspaceSwitcherSheet
        visible={switcherOpen}
        onClose={() => setSwitcherOpen(false)}
      />
    </ScreenWrapper>
  );
}
