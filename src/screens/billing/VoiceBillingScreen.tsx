import type { BottomTabScreenProps } from '@react-navigation/bottom-tabs';
import type { CompositeScreenProps } from '@react-navigation/native';
import type { NativeStackScreenProps } from '@react-navigation/native-stack';
import {
  useInfiniteQuery,
  useMutation,
  useQueryClient
} from '@tanstack/react-query';
import { FileText } from 'lucide-react-native';
import React, { useEffect, useMemo, useState } from 'react';
import { FlatList, RefreshControl, StyleSheet, Text, View } from 'react-native';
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
import { COLORS } from '../../config/theme';
import {
  cancelRecording,
  startRecording,
  stopRecording
} from '../../native/audioRecorder';
import { errorPulse, successPulse } from '../../native/haptics';
import type {
  AppStackParamList,
  MainTabParamList
} from '../../navigation/navigationTypes';
import { billingService } from '../../services/billingService';
import { useTenantStore } from '../../store/tenantStore';
import { useToastStore } from '../../store/toastStore';
import type {
  CreateInvoicePayload,
  VoiceParseDraft
} from '../../types/billing.types';
import { openDeviceSettings } from '../../utils/permissions';
import { voiceTextParseSchema } from '../../validations/billing.validation';

type Props = CompositeScreenProps<
  BottomTabScreenProps<MainTabParamList, 'BillingTab'>,
  NativeStackScreenProps<AppStackParamList>
>;

export function VoiceBillingScreen({ navigation }: Props): React.JSX.Element {
  const queryClient = useQueryClient();
  const activeTenantId = useTenantStore((s) => s.activeTenantId);
  const showToast = useToastStore((s) => s.showToast);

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

  return (
    <ScreenWrapper
      edges={['top']}
      className="bg-canvas"
      header={
        <AppHeader
          variant="workspace"
          onPressWorkspace={() => setSwitcherOpen(true)}
          onPressSettings={() => navigation.navigate('BotConfig')}
          onPressProfile={() => navigation.navigate('ProfileSettings')}
        />
      }
    >
      <FlatList
        data={invoices}
        keyExtractor={(item) => item.id}
        contentContainerClassName="flex-grow bg-surface pb-6"
        refreshControl={
          <RefreshControl
            refreshing={invoicesQuery.isRefetching}
            onRefresh={() => void invoicesQuery.refetch()}
            tintColor={COLORS.primary}
          />
        }
        onEndReached={() => {
          if (invoicesQuery.hasNextPage && !invoicesQuery.isFetchingNextPage) {
            void invoicesQuery.fetchNextPage();
          }
        }}
        onEndReachedThreshold={0.4}
        ListHeaderComponent={
          <View>
            <View className="bg-surface px-4 pb-4 pt-3">
              <VoiceMicButton
                recording={recording}
                parsing={isParsing}
                durationMs={durationMs}
                onPressToggle={() => void handleToggleRecording()}
                onPressCancel={() => void handleCancelRecording()}
              />

              <View
                style={{
                  borderTopWidth: StyleSheet.hairlineWidth,
                  borderTopColor: COLORS.border
                }}
                className="mt-3 pt-3"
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
                  className="mt-2.5"
                />
              </View>
            </View>

            <View className="h-2 bg-canvas" />

            <View
              style={{
                borderBottomWidth: StyleSheet.hairlineWidth,
                borderBottomColor: COLORS.border
              }}
              className="bg-surface px-4 py-3"
            >
              <Text
                style={{ fontSize: 14, fontWeight: '600' }}
                className="text-ink"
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
          />
        )}
        ListEmptyComponent={
          invoicesQuery.isLoading ? (
            <Loader label="Loading invoices..." />
          ) : (
            <EmptyState
              icon={<FileText size={26} color={COLORS.primary} />}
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

      <WorkspaceSwitcherSheet
        visible={switcherOpen}
        onClose={() => setSwitcherOpen(false)}
      />
    </ScreenWrapper>
  );
}
