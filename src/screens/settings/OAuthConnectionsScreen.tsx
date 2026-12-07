import type { NativeStackScreenProps } from '@react-navigation/native-stack';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Camera, IndianRupee, Megaphone, MessageCircle } from 'lucide-react-native';
import React, { useEffect, useState } from 'react';
import {
  StyleSheet,
  Text,
  TouchableOpacity,
  View
} from 'react-native';
import { AppHeader } from '../../components/layout/AppHeader';
import { ScreenWrapper } from '../../components/layout/ScreenWrapper';
import { OAuthProviderCard } from '../../components/settings/OAuthProviderCard';
import {
  SETTINGS_BLUE,
  SettingsDivider,
  SettingsGroupCard,
  SettingsSectionLabel
} from '../../components/settings/SettingsPrimitives';
import { UpiSetupModal } from '../../components/settings/UpiSetupModal';
import { Button } from '../../components/ui/Button';
import { HeaderRefreshButton } from '../../components/ui/HeaderRefreshButton';
import { ModalSheet } from '../../components/ui/ModalSheet';
import { errorPulse, lightTap, successPulse } from '../../native/haptics';
import { launchOAuthFlow } from '../../native/oauthBrowser';
import type { AppStackParamList } from '../../navigation/navigationTypes';
import { tenantService } from '../../services/tenantService';
import { useTenantStore } from '../../store/tenantStore';
import { useToastStore } from '../../store/toastStore';
import { StatusFixLine } from '../../components/ui/StatusFixLine';
import { getStatusPalette } from '../../theme/statusTokens';
import { useResponsiveScale } from '../../theme/responsive';
import { FONT_FAMILY } from '../../theme/typography';
import { useAppTheme } from '../../theme/useAppTheme';
import type { OAuthProvider } from '../../types/tenant.types';

type Props = NativeStackScreenProps<AppStackParamList, 'OAuthConnections'>;

const DISCONNECT_LABELS: Record<OAuthProvider, string> = {
  WHATSAPP_CLOUD: 'WhatsApp',
  META_ADS: 'Meta Ads & Instagram'
};

export function OAuthConnectionsScreen({
  navigation,
  route
}: Props): React.JSX.Element {
  const queryClient = useQueryClient();
  const activeTenantId = useTenantStore((s) => s.activeTenantId);
  const showToast = useToastStore((s) => s.showToast);
  const { colors, isDark } = useAppTheme();
  const { rf } = useResponsiveScale();

  const [busyAppKey, setBusyAppKey] = useState<string | null>(null);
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
      void Promise.all([
        queryClient.invalidateQueries({
          queryKey: ['oauth-connections', activeTenantId]
        }),
        queryClient.invalidateQueries({
          queryKey: ['whatsapp-connection', activeTenantId]
        }),
        queryClient.invalidateQueries({
          queryKey: ['activities-live', activeTenantId]
        })
      ]);
      showToast({ type: 'info', message: 'App disconnected' });
    },
    onError: (error: Error) => {
      errorPulse();
      showToast({ type: 'error', message: error.message });
    }
  });

  const handleConnect = async (
    appKey: string,
    provider: OAuthProvider
  ): Promise<void> => {
    setBusyAppKey(appKey);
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
          }),
          queryClient.invalidateQueries({
            queryKey: ['activities-live', activeTenantId]
          })
        ]);
        showToast({
          type: 'success',
          message:
            provider === 'WHATSAPP_CLOUD'
              ? 'WhatsApp connected'
              : 'Meta & Instagram connected'
        });
      } else if (result.status === 'error') {
        errorPulse();
        showToast({
          type: 'error',
          message: result.reason ?? 'Connection failed'
        });
      }
    } catch (error) {
      errorPulse();
      const msg = error instanceof Error ? error.message : 'Unable to connect';
      showToast({ type: 'error', message: msg });
    } finally {
      setBusyAppKey(null);
    }
  };

  const connectionByProvider = new Map(
    (connectionsQuery.data ?? []).map((conn) => [conn.provider, conn])
  );

  const existingWhatsApp = connectionByProvider.get('WHATSAPP_CLOUD');
  const resolvedWhatsApp =
    whatsappQuery.data?.status === 'CONNECTED'
      ? {
          id: existingWhatsApp?.id ?? 'whatsapp-cloud',
          tenantId: activeTenantId ?? '',
          connectedByProfileId: existingWhatsApp?.connectedByProfileId ?? '',
          provider: 'WHATSAPP_CLOUD' as const,
          externalAccountId:
            whatsappQuery.data.displayPhoneNumber ??
            whatsappQuery.data.phoneNumberId ??
            existingWhatsApp?.externalAccountId ??
            '',
          metadataJson: null,
          status: 'CONNECTED' as const,
          expiresAt: null,
          updatedAt: whatsappQuery.data.connectedAt ?? new Date().toISOString()
        }
      : existingWhatsApp;

  const metaConnection = connectionByProvider.get('META_ADS');
  const upiConnected = Boolean(upiQuery.data?.isConfigured);

  return (
    <ScreenWrapper
      edges={['top', 'bottom']}
      scrollable
      header={
        <AppHeader
          variant="contextual"
          title="Connected Apps"
          onBack={() => navigation.goBack()}
          rightAction={
            <HeaderRefreshButton
              isRefreshing={
                connectionsQuery.isFetching ||
                upiQuery.isFetching ||
                whatsappQuery.isFetching
              }
              onPress={() => {
                void connectionsQuery.refetch();
                void upiQuery.refetch();
                void whatsappQuery.refetch();
              }}
              accessibilityLabel="Refresh connected apps"
            />
          }
        />
      }
      contentContainerStyle={styles.scrollContent}
    >
      {connectionsQuery.isLoading ? (
        <View>
          <SettingsSectionLabel label="Channels & Payments" />
          <SettingsGroupCard>
            {[0, 1, 2, 3].map((idx) => (
              <React.Fragment key={idx}>
                {idx > 0 ? <SettingsDivider /> : null}
                <View style={styles.skeletonRow}>
                  <View
                    style={[
                      styles.skeletonIcon,
                      { backgroundColor: isDark ? '#27272A' : '#E2E8F0' }
                    ]}
                  />
                  <View style={styles.skeletonLines}>
                    <View
                      style={[
                        styles.skeletonTitleBar,
                        { backgroundColor: isDark ? '#27272A' : '#E2E8F0' }
                      ]}
                    />
                    <View
                      style={[
                        styles.skeletonSubBar,
                        { backgroundColor: isDark ? '#18181B' : '#F1F5F9' }
                      ]}
                    />
                  </View>
                  <View
                    style={[
                      styles.skeletonPill,
                      { backgroundColor: isDark ? '#27272A' : '#E2E8F0' }
                    ]}
                  />
                </View>
              </React.Fragment>
            ))}
          </SettingsGroupCard>
        </View>
      ) : connectionsQuery.isError ? (
        <SettingsGroupCard style={styles.errorCard}>
          <Text
            style={[
              styles.errorTitle,
              { fontSize: rf(15), color: colors.textPrimary }
            ]}
          >
            Unable to load connected apps
          </Text>
          <Text style={[styles.errorSub, { fontSize: rf(13) }]}>
            Check your connection and try again.
          </Text>
          <Button
            label="Try Again"
            onPress={() => void connectionsQuery.refetch()}
            style={styles.retryBtn}
          />
        </SettingsGroupCard>
      ) : (
        <View>
          <SettingsSectionLabel label="Channels & Payments" />
          <SettingsGroupCard>
            <OAuthProviderCard
              meta={{
                provider: 'WHATSAPP_CLOUD',
                title: 'WhatsApp',
                description: 'Send customer replies, bills, and reminders'
              }}
              icon={
                <MessageCircle
                  size={20}
                  strokeWidth={2}
                  color={isDark ? '#4ADE80' : '#16A34A'}
                />
              }
              iconBackground={isDark ? '#052E16' : '#ECFDF5'}
              connection={resolvedWhatsApp}
              loading={
                busyAppKey === 'whatsapp' ||
                (disconnectMutation.isPending &&
                  confirmDisconnect === 'WHATSAPP_CLOUD')
              }
              onConnect={() => void handleConnect('whatsapp', 'WHATSAPP_CLOUD')}
              onDisconnect={() => setConfirmDisconnect('WHATSAPP_CLOUD')}
            />
            <SettingsDivider />
            <OAuthProviderCard
              meta={{
                provider: 'META_ADS',
                title: 'Instagram',
                description: 'Auto-reply to DMs and capture leads'
              }}
              icon={
                <Camera
                  size={20}
                  strokeWidth={2}
                  color={isDark ? '#A5B4FC' : '#4F46E5'}
                />
              }
              iconBackground={isDark ? '#1E1B4B' : '#EEF2FF'}
              connection={metaConnection}
              loading={
                busyAppKey === 'instagram' ||
                (disconnectMutation.isPending &&
                  confirmDisconnect === 'META_ADS')
              }
              onConnect={() => void handleConnect('instagram', 'META_ADS')}
              onDisconnect={() => setConfirmDisconnect('META_ADS')}
            />
            <SettingsDivider />
            <OAuthProviderCard
              meta={{
                provider: 'META_ADS',
                title: 'Meta Ads',
                description: 'Sync Facebook & Instagram lead forms'
              }}
              icon={
                <Megaphone
                  size={20}
                  strokeWidth={2}
                  color={isDark ? '#60A5FA' : SETTINGS_BLUE}
                />
              }
              iconBackground={isDark ? '#1E293B' : '#EFF6FF'}
              connection={metaConnection}
              loading={
                busyAppKey === 'meta_ads' ||
                (disconnectMutation.isPending &&
                  confirmDisconnect === 'META_ADS')
              }
              onConnect={() => void handleConnect('meta_ads', 'META_ADS')}
              onDisconnect={() => setConfirmDisconnect('META_ADS')}
            />
            <SettingsDivider />
            <View style={styles.upiRowWrap}>
              <View style={styles.upiRow}>
                <View
                  style={[
                    styles.upiIconBox,
                    { backgroundColor: isDark ? '#451A03' : '#FFF7ED' }
                  ]}
                >
                  <IndianRupee
                    size={20}
                    strokeWidth={2.1}
                    color={isDark ? '#FB923C' : '#EA580C'}
                  />
                </View>
                <View style={styles.upiTextWrap}>
                  <Text
                    numberOfLines={1}
                    style={[
                      styles.upiTitle,
                      { fontSize: rf(15), color: colors.textPrimary }
                    ]}
                  >
                    Direct UPI
                  </Text>
                  <Text
                    numberOfLines={2}
                    style={[styles.upiSub, { fontSize: rf(12.5) }]}
                  >
                    {upiQuery.data?.upiId ?? 'Accept zero-fee UPI payments on bills'}
                  </Text>
                </View>
                {(() => {
                  const upiPalette = getStatusPalette(
                    upiConnected ? 'active' : 'disconnected',
                    isDark
                  );
                  return (
                    <TouchableOpacity
                      activeOpacity={0.78}
                      onPress={() => {
                        lightTap();
                        setUpiModalOpen(true);
                      }}
                      style={[
                        styles.upiPill,
                        {
                          backgroundColor: upiPalette.bg,
                          borderColor: upiPalette.border
                        }
                      ]}
                      accessibilityRole="button"
                      accessibilityLabel={`Direct UPI: ${upiPalette.label}`}
                    >
                      <Text
                        style={[
                          styles.upiPillText,
                          {
                            fontSize: rf(12.5),
                            color: upiPalette.color
                          }
                        ]}
                      >
                        {upiPalette.label}
                      </Text>
                    </TouchableOpacity>
                  );
                })()}
              </View>

              {!upiConnected ? (
                <StatusFixLine
                  tone="disconnected"
                  message="Direct UPI disconnected. Add your UPI ID to receive payments"
                  actionLabel="Connect"
                  onPress={() => setUpiModalOpen(true)}
                />
              ) : null}
            </View>
          </SettingsGroupCard>
        </View>
      )}

      <UpiSetupModal
        visible={upiModalOpen}
        initialUpiId={upiQuery.data?.upiId}
        initialPayeeName={upiQuery.data?.upiPayeeName}
        initialBankName={upiQuery.data?.bankName}
        initialBankAccountHolder={upiQuery.data?.bankAccountHolder}
        initialBankAccountNumber={upiQuery.data?.bankAccountNumber}
        initialBankIfscCode={upiQuery.data?.bankIfscCode}
        onClose={() => setUpiModalOpen(false)}
      />

      <ModalSheet
        visible={confirmDisconnect !== null}
        title="Disconnect App"
        onClose={() => setConfirmDisconnect(null)}
        footer={
          <Button
            label="Disconnect"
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
        <Text
          style={[
            styles.disconnectCopy,
            { fontSize: rf(14), color: colors.textSecondary }
          ]}
        >
          Disconnecting{' '}
          {confirmDisconnect ? DISCONNECT_LABELS[confirmDisconnect] : 'this app'}{' '}
          will pause automated messages using it until reconnected.
        </Text>
      </ModalSheet>
    </ScreenWrapper>
  );
}

const styles = StyleSheet.create({
  scrollContent: {
    gap: 18,
    paddingBottom: 28
  },
  skeletonRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 14,
    paddingVertical: 14,
    gap: 12
  },
  skeletonIcon: {
    width: 40,
    height: 40,
    borderRadius: 11
  },
  skeletonLines: {
    flex: 1,
    gap: 6
  },
  skeletonTitleBar: {
    width: '45%',
    height: 14,
    borderRadius: 7
  },
  skeletonSubBar: {
    width: '72%',
    height: 11,
    borderRadius: 6
  },
  skeletonPill: {
    width: 84,
    height: 32,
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
  upiRowWrap: {
    paddingHorizontal: 14,
    paddingVertical: 14
  },
  upiRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 12
  },
  upiIconBox: {
    width: 40,
    height: 40,
    borderRadius: 11,
    alignItems: 'center',
    justifyContent: 'center',
    flexShrink: 0
  },
  upiTextWrap: {
    flex: 1,
    justifyContent: 'center'
  },
  upiTitle: {
    fontFamily: FONT_FAMILY.semibold
  },
  upiSub: {
    marginTop: 2,
    fontFamily: FONT_FAMILY.regular,
    color: '#64748B'
  },
  upiPill: {
    minWidth: 94,
    minHeight: 44,
    paddingHorizontal: 14,
    borderRadius: 999,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
    flexShrink: 0
  },
  upiPillText: {
    fontFamily: FONT_FAMILY.semibold
  },
  disconnectCopy: {
    fontFamily: FONT_FAMILY.regular,
    lineHeight: 20
  }
});
