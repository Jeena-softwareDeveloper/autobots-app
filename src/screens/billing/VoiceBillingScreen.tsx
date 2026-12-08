import { useNavigation } from '@react-navigation/native';
import type { NativeStackNavigationProp } from '@react-navigation/native-stack';
import {
  useInfiniteQuery,
  useMutation,
  useQueryClient
} from '@tanstack/react-query';
import { FileText } from 'lucide-react-native';
import React, { useEffect, useMemo, useState } from 'react';
import { FlatList, StyleSheet, Text, View } from 'react-native';
import { InvoiceListCard } from '../../components/billing/InvoiceListCard';
import { InvoicePreviewCard } from '../../components/billing/InvoicePreviewCard';
import { VoiceMicButton } from '../../components/billing/VoiceMicButton';
import { AppHeader } from '../../components/layout/AppHeader';
import { ScreenWrapper } from '../../components/layout/ScreenWrapper';
import { WorkspaceSwitcherSheet } from '../../components/settings/WorkspaceSwitcherSheet';
import { Button } from '../../components/ui/Button';
import { EmptyState } from '../../components/ui/EmptyState';
import { Input } from '../../components/ui/Input';
import { Loader } from '../../components/ui/Loader';
import {
  cancelRecording,
  startRecording,
  stopRecording
} from '../../native/audioRecorder';
import { errorPulse, successPulse } from '../../native/haptics';
import type { AppStackParamList } from '../../navigation/navigationTypes';
import { billingService } from '../../services/billingService';
import { recoveryService } from '../../services/recoveryService';
import { useTenantStore } from '../../store/tenantStore';
import { useToastStore } from '../../store/toastStore';
import { useResponsiveScale } from '../../theme/responsive';
import { FONT_FAMILY } from '../../theme/typography';
import { useAppTheme } from '../../theme/useAppTheme';
import type {
  CreateInvoicePayload,
  VoiceParseDraft
} from '../../types/billing.types';
import { openDeviceSettings } from '../../utils/permissions';
import { voiceTextParseSchema } from '../../validations/billing.validation';

export interface VoiceBillingScreenProps {
  embedded?: boolean;
}

export function VoiceBillingScreen({
  embedded = false
}: VoiceBillingScreenProps = {}): React.JSX.Element {
  const navigation = useNavigation<NativeStackNavigationProp<AppStackParamList>>();
  const queryClient = useQueryClient();
  const activeTenantId = useTenantStore((s) => s.activeTenantId);
  const showToast = useToastStore((s) => s.showToast);
  const { colors } = useAppTheme();
  const { rf } = useResponsiveScale();

  const [recording, setRecording] = useState(false);
  const [durationMs, setDurationMs] = useState(0);
  const [quickNote, setQuickNote] = useState('');
  const [draft, setDraft] = useState<VoiceParseDraft | null>(null);
  const [switcherOpen, setSwitcherOpen] = useState(false);

  useEffect(() => {
    if (!recording) {
      return;
    }
    const startedAt = Date.now();
    const timer = setInterval(() => {
      setDurationMs(Date.now() - startedAt);
    }, 250);
    return () => clearInterval(timer);
  }, [recording]);

  const invoicesQuery = useInfiniteQuery({
    queryKey: ['invoices', activeTenantId],
    queryFn: ({ pageParam }) =>
      billingService.listInvoices({ cursor: pageParam, limit: 20 }),
    initialPageParam: undefined as string | undefined,
    getNextPageParam: (lastPage) => lastPage.nextCursor ?? undefined,
    enabled: Boolean(activeTenantId)
  });

  const invoices = useMemo(
    () => invoicesQuery.data?.pages.flatMap((p) => p.items) ?? [],
    [invoicesQuery.data]
  );

  const parseAudioMutation = useMutation({
    mutationFn: (payload: { uri: string; mimeType: string }) =>
      billingService.parseVoiceAudio(payload.uri, payload.mimeType),
    onSuccess: (parsedDraft) => {
      successPulse();
      setDraft(parsedDraft);
    },
    onError: (error: Error) => {
      errorPulse();
      showToast({ type: 'error', message: error.message });
    }
  });

  const parseTextMutation = useMutation({
    mutationFn: (text: string) => billingService.parseVoiceText(text),
    onSuccess: (parsedDraft) => {
      successPulse();
      setQuickNote('');
      setDraft(parsedDraft);
    },
    onError: (error: Error) => {
      errorPulse();
      showToast({ type: 'error', message: error.message });
    }
  });

  const createInvoiceMutation = useMutation({
    mutationFn: (payload: CreateInvoicePayload) =>
      billingService.createInvoice(payload),
    onSuccess: () => {
      successPulse();
      setDraft(null);
      void queryClient.invalidateQueries({ queryKey: ['invoices', activeTenantId] });
      void queryClient.invalidateQueries({ queryKey: ['recovery-dues', activeTenantId] });
      void queryClient.invalidateQueries({
        queryKey: ['recovery-summary', activeTenantId]
      });
      void queryClient.invalidateQueries({
        queryKey: ['dashboard-summary', activeTenantId]
      });
      showToast({
        type: 'success',
        message: 'Invoice created & queued for WhatsApp delivery!'
      });
    },
    onError: (error: Error) => {
      errorPulse();
      showToast({ type: 'error', message: error.message });
    }
  });

  const remindMutation = useMutation({
    mutationFn: (invoiceId: string) =>
      recoveryService.createAndSendPaymentLink(invoiceId),
    onSuccess: () => {
      successPulse();
      showToast({
        type: 'success',
        message: 'Payment reminder & UPI link queued'
      });
    },
    onError: (error: Error) => {
      errorPulse();
      showToast({ type: 'error', message: error.message });
    }
  });

  const markPaidMutation = useMutation({
    mutationFn: (invoiceId: string) => recoveryService.markInvoicePaid(invoiceId),
    onSuccess: () => {
      successPulse();
      void queryClient.invalidateQueries({ queryKey: ['invoices', activeTenantId] });
      void queryClient.invalidateQueries({ queryKey: ['recovery-dues', activeTenantId] });
      void queryClient.invalidateQueries({
        queryKey: ['recovery-summary', activeTenantId]
      });
      void queryClient.invalidateQueries({
        queryKey: ['dashboard-summary', activeTenantId]
      });
      showToast({ type: 'success', message: 'Invoice marked as paid' });
    },
    onError: (error: Error) => {
      errorPulse();
      showToast({ type: 'error', message: error.message });
    }
  });

  const handleToggleRecording = async (): Promise<void> => {
    if (!recording) {
      try {
        setDurationMs(0);
        await startRecording();
        setRecording(true);
      } catch (error) {
        const msg = error instanceof Error ? error.message : 'Unable to record audio';
        if (msg === 'MICROPHONE_PERMISSION_DENIED_PERMANENTLY') {
          showToast({
            type: 'warning',
            message: 'Enable Microphone permission in device settings'
          });
          await openDeviceSettings();
          return;
        }
        showToast({ type: 'error', message: msg });
      }
      return;
    }

    setRecording(false);
    try {
      const recorded = await stopRecording();
      parseAudioMutation.mutate({
        uri: recorded.uri,
        mimeType: recorded.mimeType
      });
    } catch (error) {
      const msg = error instanceof Error ? error.message : 'Failed to stop recording';
      showToast({ type: 'error', message: msg });
    }
  };

  const handleCancelRecording = async (): Promise<void> => {
    setRecording(false);
    setDurationMs(0);
    await cancelRecording();
  };

  const handleParseText = (): void => {
    const parsed = voiceTextParseSchema.safeParse({ textTranscript: quickNote });
    if (!parsed.success) {
      showToast({
        type: 'error',
        message: parsed.error.issues[0]?.message ?? 'Enter billing note'
      });
      return;
    }
    parseTextMutation.mutate(parsed.data.textTranscript);
  };

  const isParsing = parseAudioMutation.isPending || parseTextMutation.isPending;

  const content = (
    <View style={[styles.flexOne, { backgroundColor: colors.canvas }]}>
      <FlatList
        data={invoices}
        keyExtractor={(item) => item.id}
        keyboardShouldPersistTaps="handled"
        contentContainerStyle={[
          styles.listContent,
          { backgroundColor: colors.surface }
        ]}
        overScrollMode="never"
        onEndReached={() => {
          if (invoicesQuery.hasNextPage && !invoicesQuery.isFetchingNextPage) {
            void invoicesQuery.fetchNextPage();
          }
        }}
        onEndReachedThreshold={0.4}
        ListHeaderComponent={
          <View>
            <View
              style={[styles.voiceTopBox, { backgroundColor: colors.surface }]}
            >
              <VoiceMicButton
                recording={recording}
                parsing={isParsing}
                durationMs={durationMs}
                onPressToggle={() => void handleToggleRecording()}
                onPressCancel={() => void handleCancelRecording()}
              />

              <View
                style={[
                  styles.quickNoteWrap,
                  { borderTopColor: colors.border }
                ]}
              >
                <Input
                  value={quickNote}
                  onChangeText={setQuickNote}
                  placeholder="Or type quick bill note..."
                />
                <Button
                  label="Draft bill"
                  variant="secondary"
                  loading={parseTextMutation.isPending}
                  onPress={handleParseText}
                  style={styles.draftBtn}
                />
              </View>
            </View>

            <View
              style={[styles.sectionBand, { backgroundColor: colors.canvas }]}
            />

            <View
              style={[
                styles.sectionTitleBar,
                {
                  backgroundColor: colors.surface,
                  borderBottomColor: colors.border
                }
              ]}
            >
              <Text
                style={[
                  styles.sectionTitleText,
                  { fontSize: rf(14.5), color: colors.textPrimary }
                ]}
              >
                Recent invoices
              </Text>
            </View>
          </View>
        }
        renderItem={({ item }) => (
          <InvoiceListCard
            invoice={item}
            onPress={() =>
              navigation.navigate('InvoiceDetail', { invoiceId: item.id })
            }
            onPressRemind={() => remindMutation.mutate(item.id)}
            onPressMarkPaid={() => markPaidMutation.mutate(item.id)}
          />
        )}
        ListEmptyComponent={
          invoicesQuery.isLoading ? (
            <Loader label="Loading invoices..." />
          ) : (
            <EmptyState
              icon={<FileText size={26} color="#0052CC" />}
              title="No invoices yet"
              description="Tap the microphone above and speak your bill to generate a GST PDF."
            />
          )
        }
      />

      <InvoicePreviewCard
        visible={draft !== null}
        draft={draft}
        submitting={createInvoiceMutation.isPending}
        onClose={() => setDraft(null)}
        onConfirmSend={async (payload) => {
          await createInvoiceMutation.mutateAsync(payload);
        }}
      />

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
      keyboardAvoiding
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
  listContent: {
    flexGrow: 1,
    paddingBottom: 24
  },
  voiceTopBox: {
    paddingHorizontal: 16,
    paddingTop: 12,
    paddingBottom: 16
  },
  quickNoteWrap: {
    marginTop: 12,
    paddingTop: 12,
    borderTopWidth: StyleSheet.hairlineWidth
  },
  draftBtn: {
    marginTop: 10
  },
  sectionBand: {
    height: 8
  },
  sectionTitleBar: {
    paddingHorizontal: 16,
    paddingVertical: 12,
    borderBottomWidth: StyleSheet.hairlineWidth
  },
  sectionTitleText: {
    fontFamily: FONT_FAMILY.semibold
  }
});
