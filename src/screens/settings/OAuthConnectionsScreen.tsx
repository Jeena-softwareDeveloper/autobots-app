import type { NativeStackScreenProps } from '@react-navigation/native-stack';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { CheckCircle2, IndianRupee } from 'lucide-react-native';
import React, { useEffect, useState } from 'react';
import { Pressable, RefreshControl, Text, View } from 'react-native';
import { AppHeader } from '../../components/layout/AppHeader';
import { ScreenWrapper } from '../../components/layout/ScreenWrapper';
import {
  OAuthProviderCard,
  type OAuthProviderMeta
} from '../../components/settings/OAuthProviderCard';
import { UpiSetupModal } from '../../components/settings/UpiSetupModal';
import { Button } from '../../components/ui/Button';
import { Loader } from '../../components/ui/Loader';
import { ModalSheet } from '../../components/ui/ModalSheet';
import { COLORS } from '../../config/theme';
import { BOT_BRAND } from '../../config/brand';
import { errorPulse, successPulse } from '../../native/haptics';
import { launchOAuthFlow } from '../../native/oauthBrowser';
import type { AppStackParamList } from '../../navigation/navigationTypes';
import { tenantService } from '../../services/tenantService';
import { useTenantStore } from '../../store/tenantStore';
import { useToastStore } from '../../store/toastStore';
import type { OAuthProvider } from '../../types/tenant.types';

type Props = NativeStackScreenProps<AppStackParamList, 'OAuthConnections'>;

const PROVIDERS: OAuthProviderMeta[] = [
  {
    provider: 'WHATSAPP_CLOUD',
    title: 'WhatsApp Business Cloud',
    description: `Send outreach, ${BOT_BRAND.name} replies, GST PDF bills, and payment reminders directly from your official WhatsApp number.`
  },
  {
    provider: 'META_ADS',
    title: 'Meta Ads Leadgen',
    description: `Capture Facebook and Instagram Lead Ad submissions in real time and let ${BOT_BRAND.name} follow up instantly.`
  }
];

export function OAuthConnectionsScreen({
  navigation,
  route
}: Props): React.JSX.Element {
  const queryClient = useQueryClient();
  const activeTenantId = useTenantStore((s) => s.activeTenantId);
  const showToast = useToastStore((s) => s.showToast);

  const [busyProvider, setBusyProvider] = useState<OAuthProvider | null>(null);
  const [confirmDisconnect, setConfirmDisconnect] =
    useState<OAuthProvider | null>(null);
  const [upiModalOpen, setUpiModalOpen] = useState(false);

  const connectionsQuery = useQuery({
    queryKey: ['oauth-connections', activeTenantId],
    queryFn: () => tenantService.getOAuthConnections(),
    enabled: Boolean(activeTenantId)
  });

  const upiQuery = useQuery({
    queryKey: ['upi-config', activeTenantId],
    queryFn: () => tenantService.getUpiConfig(),
    enabled: Boolean(activeTenantId)
  });

  const whatsappQuery = useQuery({
    queryKey: ['whatsapp-connection', activeTenantId],
    queryFn: () => tenantService.getWhatsAppConnection(),
    enabled: Boolean(activeTenantId)
  });

  useEffect(() => {
    if (route.params?.status === 'connected') {
      successPulse();
      void queryClient.invalidateQueries({
        queryKey: ['oauth-connections', activeTenantId]
      });
      showToast({
        type: 'success',
        message: `${route.params.provider ?? 'App'} connected successfully`
      });
    }
  }, [
    activeTenantId,
    queryClient,
    route.params?.provider,
    route.params?.status,
    showToast
  ]);

  const disconnectMutation = useMutation({
    mutationFn: (provider: OAuthProvider) =>
      provider === 'WHATSAPP_CLOUD'
        ? tenantService.disconnectWhatsApp()
        : tenantService.disconnectOAuth(provider),
    onSuccess: () => {
      successPulse();
      setConfirmDisconnect(null);
      void queryClient.invalidateQueries({
        queryKey: ['oauth-connections', activeTenantId]
      });
      void queryClient.invalidateQueries({
        queryKey: ['whatsapp-connection', activeTenantId]
      });
      showToast({ type: 'info', message: 'App disconnected' });
    },
    onError: (error: Error) => {
      errorPulse();
      showToast({ type: 'error', message: error.message });
    }
  });

  const handleConnect = async (provider: OAuthProvider): Promise<void> => {
    setBusyProvider(provider);
    try {
      const authResult =
        provider === 'WHATSAPP_CLOUD'
          ? await tenantService.getWhatsAppConnectUrl()
          : await tenantService.getOAuthUrl(provider);
      const result = await launchOAuthFlow(
        authResult.authorizationUrl,
        provider === 'WHATSAPP_CLOUD' ? 'oauth/whatsapp' : 'oauth/callback'
      );

      if (result.status === 'connected') {
        successPulse();
        await Promise.all([
          queryClient.invalidateQueries({
            queryKey: ['oauth-connections', activeTenantId]
          }),
          queryClient.invalidateQueries({
            queryKey: ['whatsapp-connection', activeTenantId]
          })
        ]);
        showToast({
          type: 'success',
          message:
            provider === 'WHATSAPP_CLOUD'
              ? 'WhatsApp Business connected successfully'
              : `${provider} connected successfully`
        });
      } else if (result.status === 'error') {
        errorPulse();
        showToast({
          type: 'error',
          message: result.reason ?? 'OAuth connection failed'
        });
      }
    } catch (error) {
      errorPulse();
      const msg = error instanceof Error ? error.message : 'Unable to start OAuth';
      showToast({ type: 'error', message: msg });
    } finally {
      setBusyProvider(null);
    }
  };

  const connectionByProvider = new Map(
    (connectionsQuery.data ?? []).map((conn) => [conn.provider, conn])
  );
  const connectedCount =
    Array.from(connectionByProvider.values()).filter((c) => c.status === 'CONNECTED')
      .length + (upiQuery.data?.isConfigured ? 1 : 0);

  return (
    <ScreenWrapper
      edges={['top', 'bottom']}
      scrollable
      className="bg-[#F8FAFC]"
      refreshControl={
        <RefreshControl
          refreshing={connectionsQuery.isRefetching}
          onRefresh={() => void connectionsQuery.refetch()}
          tintColor={COLORS.primary}
        />
      }
      header={
        <AppHeader
          variant="contextual"
          title="Connected Apps"
          subtitle={`${connectedCount} of ${PROVIDERS.length + 1} linked`}
          onBack={() => navigation.goBack()}
        />
      }
      contentClassName="gap-3 bg-[#F8FAFC] pb-8"
    >
      {connectionsQuery.isLoading ? (
        <Loader label="Loading app connections..." />
      ) : (
        PROVIDERS.map((meta) => {
          const existing = connectionByProvider.get(meta.provider);
          const resolvedConnection =
            meta.provider === 'WHATSAPP_CLOUD' && whatsappQuery.data?.status === 'CONNECTED'
              ? {
                  id: existing?.id ?? 'whatsapp-cloud',
                  tenantId: activeTenantId ?? '',
                  connectedByProfileId: existing?.connectedByProfileId ?? '',
                  provider: 'WHATSAPP_CLOUD' as const,
                  externalAccountId:
                    whatsappQuery.data.displayPhoneNumber ??
                    whatsappQuery.data.phoneNumberId ??
                    existing?.externalAccountId ??
                    '',
                  metadataJson: {
                    displayPhoneNumber: whatsappQuery.data.displayPhoneNumber,
                    verifiedName: whatsappQuery.data.verifiedName,
                    wabaId: whatsappQuery.data.wabaId
                  },
                  status: 'CONNECTED' as const,
                  expiresAt: null,
                  updatedAt: whatsappQuery.data.connectedAt ?? new Date().toISOString()
                }
              : existing;

          return (
            <OAuthProviderCard
              key={meta.provider}
              meta={meta}
              connection={resolvedConnection}
              highlighted={route.params?.provider === meta.provider}
              loading={
                busyProvider === meta.provider ||
                (disconnectMutation.isPending && confirmDisconnect === meta.provider)
              }
              onConnect={() => void handleConnect(meta.provider)}
              onDisconnect={() => setConfirmDisconnect(meta.provider)}
            />
          );
        })
      )}

      <View
        className={`gap-3 rounded-2xl border bg-white p-3.5 ${
          upiQuery.data?.isConfigured ? 'border-[#BBF7D0]' : 'border-[#E2E8F0]'
        }`}
      >
        <View className="flex-row items-center justify-between gap-2.5">
          <View className="flex-1 flex-row items-center gap-3">
            <View className="h-11 w-11 items-center justify-center rounded-xl bg-[#ECFDF5]">
              <IndianRupee size={21} strokeWidth={2} color="#16A34A" />
            </View>
            <View className="flex-1">
              <Text style={{ fontSize: 15, fontWeight: '600' }} className="text-[#0F172A]">
                Direct UPI ID
              </Text>
              <Text numberOfLines={1} style={{ fontSize: 12 }} className="mt-0.5 text-[#64748B]">
                {upiQuery.data?.upiId ?? 'Receive zero-fee UPI payments on WhatsApp'}
              </Text>
            </View>
          </View>

          <Pressable
            onPress={() => setUpiModalOpen(true)}
            className={`min-h-[34px] flex-row items-center gap-1 rounded-full px-3 ${
              upiQuery.data?.isConfigured ? 'bg-[#ECFDF5]' : 'bg-[#2563EB]'
            }`}
            accessibilityRole="button"
          >
            {upiQuery.data?.isConfigured ? (
              <CheckCircle2 size={13} strokeWidth={2.2} color="#16A34A" />
            ) : null}
            <Text
              style={{ fontSize: 12, fontWeight: '600' }}
              className={upiQuery.data?.isConfigured ? 'text-[#16A34A]' : 'text-white'}
            >
              {upiQuery.data?.isConfigured ? 'Connected' : 'Add UPI ID'}
            </Text>
          </Pressable>
        </View>
      </View>

      <UpiSetupModal
        visible={upiModalOpen}
        initialUpiId={upiQuery.data?.upiId}
        initialPayeeName={upiQuery.data?.upiPayeeName}
        onClose={() => setUpiModalOpen(false)}
      />

      <ModalSheet
        visible={confirmDisconnect !== null}
        title="Disconnect Integration"
        onClose={() => setConfirmDisconnect(null)}
        footer={
          <Button
            label="Disconnect App"
            variant="danger"
            fullWidth
            loading={disconnectMutation.isPending}
            onPress={() => {
              if (confirmDisconnect) {
                disconnectMutation.mutate(confirmDisconnect);
              }
            }}
          />
        }
      >
        <Text className="font-sans text-sm leading-5 text-secondary">
          Disconnecting {confirmDisconnect ?? ''} will immediately pause automated messages or payment links using this integration.
        </Text>
      </ModalSheet>
    </ScreenWrapper>
  );
}
