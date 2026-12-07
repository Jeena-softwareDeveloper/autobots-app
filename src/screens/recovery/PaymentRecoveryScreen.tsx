import { useNavigation } from '@react-navigation/native';
import type { NativeStackNavigationProp } from '@react-navigation/native-stack';
import {
  useInfiniteQuery,
  useMutation,
  useQuery,
  useQueryClient
} from '@tanstack/react-query';
import { BellRing, IndianRupee } from 'lucide-react-native';
import React, { useMemo, useState } from 'react';
import {
  FlatList,
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View
} from 'react-native';
import { AppHeader } from '../../components/layout/AppHeader';
import { ScreenWrapper } from '../../components/layout/ScreenWrapper';
import { DueCard } from '../../components/recovery/DueCard';
import { RecoverySummaryStrip } from '../../components/recovery/RecoverySummaryStrip';
import { WorkspaceSwitcherSheet } from '../../components/settings/WorkspaceSwitcherSheet';
import { Button } from '../../components/ui/Button';
import { EmptyState } from '../../components/ui/EmptyState';
import { Loader } from '../../components/ui/Loader';
import { ModalSheet } from '../../components/ui/ModalSheet';
import { errorPulse, lightTap, successPulse } from '../../native/haptics';
import type { AppStackParamList } from '../../navigation/navigationTypes';
import { recoveryService } from '../../services/recoveryService';
import { useTenantStore } from '../../store/tenantStore';
import { useToastStore } from '../../store/toastStore';
import { useResponsiveScale } from '../../theme/responsive';
import { FONT_FAMILY } from '../../theme/typography';
import { useAppTheme } from '../../theme/useAppTheme';
import type { DueBucket, RecoveryDueItem } from '../../types/recovery.types';
import { formatPaiseToInr } from '../../utils/currency';

export interface PaymentRecoveryScreenProps {
  embedded?: boolean;
}

const BUCKET_OPTIONS: Array<{ key: DueBucket; label: string }> = [
  { key: 'all', label: 'All Dues' },
  { key: 'due_today', label: 'Due Today' },
  { key: 'overdue', label: 'Overdue' },
  { key: 'paid', label: 'Paid' }
];

export function PaymentRecoveryScreen({
  embedded = false
}: PaymentRecoveryScreenProps = {}): React.JSX.Element {
  const navigation = useNavigation<NativeStackNavigationProp<AppStackParamList>>();
  const queryClient = useQueryClient();
  const activeTenantId = useTenantStore((s) => s.activeTenantId);
  const showToast = useToastStore((s) => s.showToast);
  const { colors, isDark } = useAppTheme();
  const { rf } = useResponsiveScale();

  const [bucket, setBucket] = useState<DueBucket>('all');
  const [activeSendInvoiceId, setActiveSendInvoiceId] = useState<string | null>(null);
  const [confirmMarkPaidItem, setConfirmMarkPaidItem] =
    useState<RecoveryDueItem | null>(null);
  const [confirmBulkReminders, setConfirmBulkReminders] = useState(false);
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

  const overdueList = useMemo(
    () =>
      dues.filter(
        (d) =>
          d.status === 'OVERDUE' ||
          (d.status !== 'PAID' &&
            d.status !== 'CANCELLED' &&
            new Date(d.dueDate).getTime() < Date.now())
      ),
    [dues]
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

  const bulkRemindersMutation = useMutation({
    mutationFn: async (items: RecoveryDueItem[]) => {
      const results = await Promise.allSettled(
        items.map((item) => recoveryService.createAndSendPaymentLink(item.id))
      );
      const sent = results.filter((r) => r.status === 'fulfilled').length;
      const failed = results.length - sent;
      return { sent, failed };
    },
    onSuccess: ({ sent, failed }) => {
      setConfirmBulkReminders(false);
      void queryClient.invalidateQueries({ queryKey: ['recovery-dues', activeTenantId] });
      if (sent > 0) {
        successPulse();
        showToast({
          type: 'success',
          message:
            failed > 0
              ? `Queued reminders for ${sent} invoice(s); ${failed} failed`
              : `Queued payment reminders for ${sent} overdue invoice(s)`
        });
      } else {
        errorPulse();
        showToast({
          type: 'error',
          message: 'Could not queue reminders. Check your UPI or WhatsApp setup.'
        });
      }
    },
    onError: (error: Error) => {
      errorPulse();
      setConfirmBulkReminders(false);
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

  const overdueActionCount =
    overdueList.length > 0
      ? overdueList.length
      : summaryQuery.data?.overdueCount ?? 0;

  const content = (
    <View style={[styles.flexOne, { backgroundColor: colors.surface }]}>
      <RecoverySummaryStrip summary={summaryQuery.data} />

      <View
        style={[
          styles.stickyControls,
          {
            backgroundColor: colors.surface,
            borderBottomColor: colors.border
          }
        ]}
      >
        {overdueList.length > 0 ? (
          <Button
            label={`Send all reminders (${overdueList.length})`}
            variant="primary"
            leftIcon={<BellRing size={17} strokeWidth={2.1} color="#FFFFFF" />}
            onPress={() => setConfirmBulkReminders(true)}
            fullWidth
          />
        ) : null}

        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          overScrollMode="never"
          contentContainerStyle={styles.filterChipsRow}
        >
          {BUCKET_OPTIONS.map((opt) => {
            const active = bucket === opt.key;
            return (
              <TouchableOpacity
                key={opt.key}
                activeOpacity={0.78}
                onPress={() => {
                  lightTap();
                  setBucket(opt.key);
                }}
                style={[
                  styles.filterChip,
                  {
                    backgroundColor: active
                      ? '#0052CC'
                      : isDark
                        ? '#18181B'
                        : '#F1F5F9',
                    borderColor: active ? '#0052CC' : colors.border
                  }
                ]}
                accessibilityRole="button"
                accessibilityState={{ selected: active }}
              >
                <Text
                  numberOfLines={1}
                  style={[
                    styles.filterChipText,
                    {
                      fontSize: rf(13),
                      color: active ? '#FFFFFF' : colors.textSecondary
                    }
                  ]}
                >
                  {opt.label}
                </Text>
              </TouchableOpacity>
            );
          })}
        </ScrollView>
      </View>

      {duesQuery.isLoading ? (
        <Loader label="Loading dues..." />
      ) : (
        <FlatList
          data={dues}
          keyExtractor={(item) => item.id}
          contentContainerStyle={styles.listContent}
          overScrollMode="never"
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
              icon={<IndianRupee size={26} color="#16A34A" />}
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
          <View style={styles.modalFooterRow}>
            <Button
              label="Cancel"
              variant="outline"
              onPress={() => setConfirmMarkPaidItem(null)}
              style={styles.flexOne}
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
              style={styles.flexOne}
            />
          </View>
        }
      >
        {confirmMarkPaidItem ? (
          <Text
            style={[
              styles.modalBodyText,
              { fontSize: rf(14.5), color: colors.textSecondary }
            ]}
          >
            Mark invoice{' '}
            <Text style={[styles.modalStrong, { color: colors.textPrimary }]}>
              {confirmMarkPaidItem.invoiceNumber}
            </Text>{' '}
            from{' '}
            <Text style={[styles.modalStrong, { color: colors.textPrimary }]}>
              {confirmMarkPaidItem.lead.contactName}
            </Text>{' '}
            for{' '}
            <Text style={[styles.modalStrong, { color: '#16A34A' }]}>
              {formatPaiseToInr(confirmMarkPaidItem.totalPaise)}
            </Text>{' '}
            as fully settled?
          </Text>
        ) : null}
      </ModalSheet>

      <ModalSheet
        visible={confirmBulkReminders}
        title="Send All Overdue Reminders?"
        onClose={() => {
          if (!bulkRemindersMutation.isPending) {
            setConfirmBulkReminders(false);
          }
        }}
        footer={
          <View style={styles.modalFooterRow}>
            <Button
              label="Cancel"
              variant="outline"
              disabled={bulkRemindersMutation.isPending}
              onPress={() => setConfirmBulkReminders(false)}
              style={styles.flexOne}
            />
            <Button
              label={`Send ${overdueActionCount} Reminders`}
              variant="primary"
              loading={bulkRemindersMutation.isPending}
              onPress={() => bulkRemindersMutation.mutate(overdueList)}
              style={styles.flexOne}
            />
          </View>
        }
      >
        <Text
          style={[
            styles.modalBodyText,
            { fontSize: rf(14.5), color: colors.textSecondary }
          ]}
        >
          This will queue a WhatsApp &amp; SMS payment reminder with a Direct UPI
          link for all{' '}
          <Text style={[styles.modalStrong, { color: colors.textPrimary }]}>
            {overdueList.length} overdue invoice
            {overdueList.length === 1 ? '' : 's'}
          </Text>{' '}
          currently loaded.
        </Text>
      </ModalSheet>

      {!embedded ? (
        <WorkspaceSwitcherSheet
          visible={switcherOpen}
          onClose={() => setSwitcherOpen(false)}
        />
      ) : null}
    </View>
  );

  if (embedded) {
    return content;
  }

  return (
    <ScreenWrapper
      edges={['top']}
      noPadding
      header={
        <AppHeader
          variant="workspace"
          onPressWorkspace={() => setSwitcherOpen(true)}
          onPressSettings={() => navigation.navigate('BotConfig')}
          onPressProfile={() => navigation.navigate('ProfileSettings')}
        />
      }
    >
      {content}
    </ScreenWrapper>
  );
}

const styles = StyleSheet.create({
  flexOne: {
    flex: 1
  },
  stickyControls: {
    paddingHorizontal: 14,
    paddingVertical: 10,
    borderBottomWidth: StyleSheet.hairlineWidth,
    gap: 10
  },
  filterChipsRow: {
    flexDirection: 'row',
    gap: 8
  },
  filterChip: {
    minHeight: 44,
    borderRadius: 999,
    borderWidth: 1,
    paddingHorizontal: 14,
    alignItems: 'center',
    justifyContent: 'center'
  },
  filterChipText: {
    fontFamily: FONT_FAMILY.semibold
  },
  listContent: {
    flexGrow: 1,
    paddingBottom: 24
  },
  modalFooterRow: {
    flexDirection: 'row',
    gap: 10
  },
  modalBodyText: {
    fontFamily: FONT_FAMILY.regular,
    lineHeight: 21
  },
  modalStrong: {
    fontFamily: FONT_FAMILY.semibold
  }
});
