import {
  type NavigationProp,
  type ParamListBase,
  type RouteProp,
  useFocusEffect,
  useNavigation,
  useRoute
} from '@react-navigation/native';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import {
  Bot,
  Camera,
  Database,
  FileSpreadsheet,
  Flag,
  HardDrive,
  Hash,
  Link2,
  Mail,
  Megaphone,
  MessageCircle,
  Plug,
  ShoppingBag,
  Users
} from 'lucide-react-native';
import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  Alert,
  AppState,
  FlatList,
  Linking,
  RefreshControl,
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View
} from 'react-native';
import { AppHeader } from '../../components/layout/AppHeader';
import { ScreenWrapper } from '../../components/layout/ScreenWrapper';
import { Button } from '../../components/ui/Button';
import { EmptyState } from '../../components/ui/EmptyState';
import { HeaderRefreshButton } from '../../components/ui/HeaderRefreshButton';
import { Input } from '../../components/ui/Input';
import { ModalSheet } from '../../components/ui/ModalSheet';
import { SearchInput } from '../../components/ui/SearchInput';
import { errorPulse, lightTap, successPulse } from '../../native/haptics';
import { launchOAuthFlow } from '../../native/oauthBrowser';
import { integrationsService } from '../../services/integrationsService';
import { useTenantStore } from '../../store/tenantStore';
import { useToastStore } from '../../store/toastStore';
import { useResponsiveScale } from '../../theme/responsive';
import { CARD_ELEVATION, DESIGN_TOKENS } from '../../theme/tokens';
import { FONT_FAMILY } from '../../theme/typography';
import { useAppTheme } from '../../theme/useAppTheme';
import type {
  IntegrationCatalogItem,
  IntegrationCategory
} from '../../types/integrations.types';

type FilterChipKey =
  | 'ALL'
  | 'META_SOCIAL'
  | 'MESSAGING'
  | 'GOOGLE'
  | 'COMMERCE_CRM';

export interface AppsScreenParams {
  focusAppKey?: string;
  autoConnect?: boolean;
}

export interface AppsScreenProps {
  embedded?: boolean;
}

const FILTER_CHIPS: Array<{ key: FilterChipKey; label: string }> = [
  { key: 'ALL', label: 'All' },
  { key: 'META_SOCIAL', label: 'Meta & Social' },
  { key: 'MESSAGING', label: 'Messaging' },
  { key: 'GOOGLE', label: 'Google Workspace' },
  { key: 'COMMERCE_CRM', label: 'Commerce & CRM' }
];

function matchesFilterChip(category: IntegrationCategory, chip: FilterChipKey): boolean {
  switch (chip) {
    case 'ALL':
      return true;
    case 'META_SOCIAL':
      return category === 'MARKETING';
    case 'MESSAGING':
      return category === 'COMMUNICATION';
    case 'GOOGLE':
      return category === 'PRODUCTIVITY';
    case 'COMMERCE_CRM':
      return category === 'COMMERCE' || category === 'CRM';
  }
}

function resolveAppVisual(
  appKey: string,
  category: IntegrationCategory,
  isDark: boolean
): {
  icon: React.ReactNode;
  bg: string;
} {
  switch (appKey) {
    case 'meta_ads':
      return {
        icon: <Megaphone size={20} strokeWidth={2} color="#1877F2" />,
        bg: isDark ? '#172554' : '#EFF6FF'
      };
    case 'facebook_pages':
    case 'facebook_leads':
      return {
        icon: <Flag size={20} strokeWidth={2} color="#1877F2" />,
        bg: isDark ? '#172554' : '#EFF6FF'
      };
    case 'instagram_business':
      return {
        icon: <Camera size={20} strokeWidth={2} color="#DB2777" />,
        bg: isDark ? '#3B0764' : '#FDF2F8'
      };
    case 'whatsapp':
      return {
        icon: <MessageCircle size={20} strokeWidth={2} color="#16A34A" />,
        bg: isDark ? '#052E16' : '#ECFDF5'
      };
    case 'telegram_bot':
      return {
        icon: <Bot size={20} strokeWidth={2} color="#0284C7" />,
        bg: isDark ? '#082F49' : '#F0F9FF'
      };
    case 'slack':
      return {
        icon: <Hash size={20} strokeWidth={2} color="#7C3AED" />,
        bg: isDark ? '#2E1065' : '#F5F3FF'
      };
    case 'gmail':
      return {
        icon: <Mail size={20} strokeWidth={2} color="#DC2626" />,
        bg: isDark ? '#450A0A' : '#FEF2F2'
      };
    case 'google_sheets':
      return {
        icon: <FileSpreadsheet size={20} strokeWidth={2} color="#16A34A" />,
        bg: isDark ? '#052E16' : '#ECFDF5'
      };
    case 'google_drive':
      return {
        icon: <HardDrive size={20} strokeWidth={2} color="#D97706" />,
        bg: isDark ? '#451A03' : '#FFFBEB'
      };
    case 'shopify':
      return {
        icon: <ShoppingBag size={20} strokeWidth={2} color="#15803D" />,
        bg: isDark ? '#052E16' : '#F0FDF4'
      };
    case 'hubspot':
      return {
        icon: <Users size={20} strokeWidth={2} color="#EA580C" />,
        bg: isDark ? '#431407' : '#FFF7ED'
      };
    default:
      if (category === 'COMMERCE' || category === 'CRM') {
        return {
          icon: <Database size={20} strokeWidth={2} color="#0052CC" />,
          bg: isDark ? '#1E293B' : '#EFF6FF'
        };
      }
      return {
        icon: <Plug size={20} strokeWidth={2} color="#0052CC" />,
        bg: isDark ? '#1E293B' : '#EFF6FF'
      };
  }
}

export function AppsScreen({
  embedded = false
}: AppsScreenProps = {}): React.JSX.Element {
  const navigation = useNavigation<NavigationProp<ParamListBase>>();
  const route =
    useRoute<RouteProp<{ Apps: AppsScreenParams | undefined }, 'Apps'>>();
  const queryClient = useQueryClient();
  const activeTenantId = useTenantStore((s) => s.activeTenantId);
  const showToast = useToastStore((s) => s.showToast);
  const { colors, isDark } = useAppTheme();
  const { rf } = useResponsiveScale();

  const focusAppKey = route.params?.focusAppKey;
  const autoConnectRequested = route.params?.autoConnect ?? false;

  const [selectedChip, setSelectedChip] = useState<FilterChipKey>('ALL');
  const [searchQuery, setSearchQuery] = useState('');
  const [busyAppKey, setBusyAppKey] = useState<string | null>(null);
  const [apiModalApp, setApiModalApp] = useState<IntegrationCatalogItem | null>(null);
  const [apiFieldValues, setApiFieldValues] = useState<Record<string, string>>({});
  const [apiFieldError, setApiFieldError] = useState<string | null>(null);

  const pendingOAuthReturnRef = useRef(false);
  const handledAutoFocusRef = useRef<string | null>(null);

  const catalogQuery = useQuery({
    queryKey: ['integrations-catalog', activeTenantId],
    queryFn: () => integrationsService.listCatalog(),
    enabled: Boolean(activeTenantId)
  });

  const invalidateIntegrationQueries = useCallback(async () => {
    await Promise.all([
      queryClient.invalidateQueries({
        queryKey: ['integrations-catalog', activeTenantId]
      }),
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
  }, [activeTenantId, queryClient]);

  useFocusEffect(
    useCallback(() => {
      if (activeTenantId) {
        void catalogQuery.refetch();
      }
    }, [activeTenantId, catalogQuery.refetch])
  );

  useEffect(() => {
    const subscription = AppState.addEventListener('change', (nextState) => {
      if (nextState === 'active' && pendingOAuthReturnRef.current) {
        pendingOAuthReturnRef.current = false;
        void invalidateIntegrationQueries();
      }
    });
    return () => {
      subscription.remove();
    };
  }, [invalidateIntegrationQueries]);

  const apps = catalogQuery.data ?? [];
  const connectedCount = useMemo(
    () => apps.filter((item) => item.connected).length,
    [apps]
  );

  const openApiKeyModal = useCallback((item: IntegrationCatalogItem) => {
    const initialValues: Record<string, string> = {};
    if (item.credentialFields.length > 0) {
      for (const field of item.credentialFields) {
        initialValues[field.key] = '';
      }
    } else {
      initialValues['apiKey'] = '';
    }
    setApiFieldValues(initialValues);
    setApiFieldError(null);
    setApiModalApp(item);
  }, []);

  const handleConnectOAuth = useCallback(
    async (item: IntegrationCatalogItem) => {
      setBusyAppKey(item.appKey);
      try {
        const res = await integrationsService.connectApp(item.appKey);
        if (res.mode === 'CONNECTED') {
          successPulse();
          await invalidateIntegrationQueries();
          showToast({
            type: 'success',
            message: `${item.displayName} connected successfully`
          });
          return;
        }

        const authUrl = res.authUrl || res.authorizationUrl;
        pendingOAuthReturnRef.current = true;
        const result = await launchOAuthFlow(authUrl);
        pendingOAuthReturnRef.current = false;
        await invalidateIntegrationQueries();

        if (result.status === 'connected') {
          successPulse();
          showToast({
            type: 'success',
            message: `${item.displayName} connected successfully`
          });
        } else if (result.status === 'error') {
          errorPulse();
          showToast({
            type: 'error',
            message: result.reason ?? `Unable to connect ${item.displayName}`
          });
        }
      } catch (error) {
        pendingOAuthReturnRef.current = false;
        if (
          error instanceof Error &&
          error.message.toLowerCase().includes('browser')
        ) {
          try {
            const retryRes = await integrationsService.connectApp(item.appKey);
            if (retryRes.mode === 'OAUTH_REDIRECT') {
              pendingOAuthReturnRef.current = true;
              await Linking.openURL(retryRes.authUrl || retryRes.authorizationUrl);
              return;
            }
          } catch {
            errorPulse();
          }
        }
        errorPulse();
        showToast({
          type: 'error',
          message:
            error instanceof Error
              ? error.message
              : `Failed to initiate ${item.displayName} connection`
        });
      } finally {
        setBusyAppKey(null);
      }
    },
    [invalidateIntegrationQueries, showToast]
  );

  const handlePressConnect = useCallback(
    (item: IntegrationCatalogItem) => {
      lightTap();
      if (item.authType === 'OAUTH2') {
        void handleConnectOAuth(item);
        return;
      }
      openApiKeyModal(item);
    },
    [handleConnectOAuth, openApiKeyModal]
  );

  useEffect(() => {
    if (!focusAppKey || apps.length === 0) {
      return;
    }
    const targetKey = `${focusAppKey}:${autoConnectRequested ? 'auto' : 'view'}`;
    if (handledAutoFocusRef.current === targetKey) {
      return;
    }
    const matched = apps.find((item) => item.appKey === focusAppKey);
    if (!matched) {
      return;
    }
    handledAutoFocusRef.current = targetKey;
    setSelectedChip('ALL');
    if (autoConnectRequested && !matched.connected) {
      handlePressConnect(matched);
    }
  }, [apps, autoConnectRequested, focusAppKey, handlePressConnect]);

  const handleSubmitApiKey = async (): Promise<void> => {
    if (!apiModalApp) {
      return;
    }
    const fields =
      apiModalApp.credentialFields.length > 0
        ? apiModalApp.credentialFields
        : [
            {
              key: 'apiKey',
              label: `${apiModalApp.displayName} API Key / Token`,
              required: true,
              secret: true,
              placeholder: 'Paste API key or token'
            }
          ];

    for (const field of fields) {
      const value = (apiFieldValues[field.key] ?? '').trim();
      if (field.required && !value) {
        setApiFieldError(`${field.label} is required`);
        return;
      }
    }

    const secretField = fields.find((f) => f.secret || f.key === 'apiKey') ?? fields[0];
    const apiKeyValue = secretField ? (apiFieldValues[secretField.key] ?? '').trim() : '';
    if (!apiKeyValue) {
      setApiFieldError('Credential token or API key is required');
      return;
    }

    const metadata: Record<string, unknown> = {};
    for (const field of fields) {
      if (field.key !== secretField?.key) {
        const val = (apiFieldValues[field.key] ?? '').trim();
        if (val) {
          metadata[field.key] = val;
        }
      }
    }

    setBusyAppKey(apiModalApp.appKey);
    setApiFieldError(null);
    try {
      await integrationsService.connectApp(apiModalApp.appKey, {
        apiKey: apiKeyValue,
        metadata: Object.keys(metadata).length > 0 ? metadata : undefined
      });
      successPulse();
      setApiModalApp(null);
      await invalidateIntegrationQueries();
      showToast({
        type: 'success',
        message: `${apiModalApp.displayName} connected successfully`
      });
    } catch (error) {
      errorPulse();
      const msg =
        error instanceof Error
          ? error.message
          : `Failed to connect ${apiModalApp.displayName}`;
      setApiFieldError(msg);
      showToast({ type: 'error', message: msg });
    } finally {
      setBusyAppKey(null);
    }
  };

  const handleConfirmDisconnect = (item: IntegrationCatalogItem): void => {
    lightTap();
    Alert.alert(
      `Disconnect ${item.displayName}?`,
      `Jeenu will stop running automated ${item.displayName} actions until reconnected.`,
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Disconnect',
          style: 'destructive',
          onPress: () => {
            void (async () => {
              setBusyAppKey(item.appKey);
              try {
                await integrationsService.disconnectApp(item.appKey);
                successPulse();
                await invalidateIntegrationQueries();
                showToast({
                  type: 'info',
                  message: `${item.displayName} disconnected`
                });
              } catch (error) {
                errorPulse();
                showToast({
                  type: 'error',
                  message:
                    error instanceof Error
                      ? error.message
                      : `Failed to disconnect ${item.displayName}`
                });
              } finally {
                setBusyAppKey(null);
              }
            })();
          }
        }
      ]
    );
  };

  const filteredApps = useMemo(() => {
    const normalizedSearch = searchQuery.toLowerCase();
    const list = apps.filter((item) => {
      if (!matchesFilterChip(item.category, selectedChip)) {
        return false;
      }
      if (!normalizedSearch) {
        return true;
      }
      return (
        item.displayName.toLowerCase().includes(normalizedSearch) ||
        item.description.toLowerCase().includes(normalizedSearch) ||
        item.appKey.toLowerCase().includes(normalizedSearch)
      );
    });

    if (!focusAppKey) {
      return list;
    }
    return [...list].sort((a, b) => {
      if (a.appKey === focusAppKey) return -1;
      if (b.appKey === focusAppKey) return 1;
      return 0;
    });
  }, [apps, focusAppKey, searchQuery, selectedChip]);

  const cardBg = isDark ? colors.surface : '#FFFFFF';
  const subtleBorder = isDark ? '#27272A' : '#E2E8F0';
  const subtitleText = catalogQuery.isLoading
    ? 'Loading connected apps...'
    : `${connectedCount} of ${apps.length} Apps Connected`;

  const modalFields =
    apiModalApp && apiModalApp.credentialFields.length > 0
      ? apiModalApp.credentialFields
      : apiModalApp
        ? [
            {
              key: 'apiKey',
              label: `${apiModalApp.displayName} API Key / Token`,
              required: true,
              secret: true,
              placeholder: 'Paste API key or token'
            }
          ]
        : [];

  return (
    <ScreenWrapper
      noPadding
      edges={
        embedded
          ? ['bottom', 'left', 'right']
          : navigation.canGoBack()
            ? ['top', 'bottom', 'left', 'right']
            : ['top', 'left', 'right']
      }
      header={
        embedded ? undefined : (
          <AppHeader
            variant="contextual"
            title="Connected Apps"
            subtitle={subtitleText}
            onBack={navigation.canGoBack() ? () => navigation.goBack() : undefined}
            rightAction={
              <HeaderRefreshButton
                isRefreshing={catalogQuery.isRefetching}
                onPress={() => {
                  void catalogQuery.refetch();
                }}
                accessibilityLabel="Refresh connected apps"
              />
            }
          />
        )
      }
    >
      <View
        style={[
          styles.filterBarContainer,
          { backgroundColor: colors.surface, borderBottomColor: colors.border }
        ]}
      >
        <View style={styles.searchWrap}>
          <SearchInput
            value={searchQuery}
            onChangeText={setSearchQuery}
            onDebouncedChange={setSearchQuery}
            debounceMs={150}
            placeholder="Search apps (Meta, WhatsApp, Sheets...)"
          />
        </View>

        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={styles.chipsScrollContent}
        >
          {FILTER_CHIPS.map((chip) => {
            const active = selectedChip === chip.key;
            return (
              <TouchableOpacity
                key={chip.key}
                activeOpacity={0.78}
                onPress={() => {
                  lightTap();
                  setSelectedChip(chip.key);
                }}
                style={[
                  styles.filterChip,
                  {
                    backgroundColor: active
                      ? DESIGN_TOKENS.primary
                      : isDark
                        ? '#18181B'
                        : DESIGN_TOKENS.canvas,
                    borderColor: active ? DESIGN_TOKENS.primary : subtleBorder
                  }
                ]}
                accessibilityRole="button"
                accessibilityState={{ selected: active }}
              >
                <Text
                  style={[
                    styles.filterChipText,
                    {
                      fontSize: rf(12.5),
                      color: active ? '#FFFFFF' : colors.textSecondary
                    }
                  ]}
                >
                  {chip.label}
                </Text>
              </TouchableOpacity>
            );
          })}
        </ScrollView>
      </View>

      {catalogQuery.isLoading ? (
        <View style={styles.skeletonWrap}>
          {[0, 1, 2, 3].map((idx) => (
            <View
              key={idx}
              style={[
                styles.skeletonCard,
                { backgroundColor: cardBg, borderColor: subtleBorder }
              ]}
            >
              <View style={styles.cardTopRow}>
                <View
                  style={[
                    styles.skeletonIcon,
                    { backgroundColor: isDark ? '#27272A' : '#E2E8F0' }
                  ]}
                />
                <View style={styles.skeletonLines}>
                  <View
                    style={[
                      styles.skeletonLineShort,
                      { backgroundColor: isDark ? '#27272A' : '#E2E8F0' }
                    ]}
                  />
                  <View
                    style={[
                      styles.skeletonLineLong,
                      { backgroundColor: isDark ? '#1F2937' : '#F1F5F9' }
                    ]}
                  />
                </View>
              </View>
            </View>
          ))}
        </View>
      ) : (
        <FlatList
          data={filteredApps}
          keyExtractor={(item) => item.appKey}
          contentContainerStyle={styles.listContent}
          refreshControl={
            <RefreshControl
              refreshing={catalogQuery.isRefetching}
              onRefresh={() => {
                void catalogQuery.refetch();
              }}
              tintColor="#0052CC"
              colors={['#0052CC']}
            />
          }
          ListEmptyComponent={
            <EmptyState
              card
              icon={<Link2 size={24} strokeWidth={2} color="#0052CC" />}
              title="No matching apps"
              description={
                catalogQuery.isError
                  ? 'Unable to load integrations catalog right now. Pull down or tap retry.'
                  : 'Try another category pill or clear your search filter.'
              }
              actionLabel={catalogQuery.isError ? 'Retry' : 'Show All Apps'}
              onAction={() => {
                if (catalogQuery.isError) {
                  void catalogQuery.refetch();
                } else {
                  setSearchQuery('');
                  setSelectedChip('ALL');
                }
              }}
            />
          }
          renderItem={({ item }) => {
            const visual = resolveAppVisual(item.appKey, item.category, isDark);
            const isBusy = busyAppKey === item.appKey;
            const isFocusedCard = focusAppKey === item.appKey;
            const statusBg = item.connected
              ? isDark
                ? '#052E16'
                : DESIGN_TOKENS.statusActiveBg
              : isDark
                ? '#27272A'
                : DESIGN_TOKENS.canvas;
            const statusColor = item.connected
              ? isDark
                ? '#4ADE80'
                : DESIGN_TOKENS.statusActiveText
              : colors.textSecondary;

            const accountSummary = item.connected
              ? item.accountLabel && item.externalAccountId
                ? `${item.accountLabel} · ${item.externalAccountId}`
                : item.accountLabel || item.externalAccountId || 'Active connection'
              : null;

            return (
              <View
                style={[
                  styles.appCard,
                  !isDark && CARD_ELEVATION,
                  {
                    backgroundColor: cardBg,
                    borderColor: isFocusedCard ? DESIGN_TOKENS.primary : subtleBorder,
                    borderWidth: isFocusedCard ? 1.5 : 1
                  }
                ]}
              >
                <View style={styles.cardTopRow}>
                  <View style={[styles.appIconBox, { backgroundColor: visual.bg }]}>
                    {visual.icon}
                  </View>

                  <View style={styles.cardInfoCol}>
                    <View style={styles.cardTitleRow}>
                      <Text
                        numberOfLines={1}
                        style={[
                          styles.appTitle,
                          { fontSize: rf(15.5), color: colors.textPrimary }
                        ]}
                      >
                        {item.displayName}
                      </Text>
                      <View style={[styles.statusPill, { backgroundColor: statusBg }]}>
                        <Text
                          style={[
                            styles.statusPillText,
                            { fontSize: rf(11), color: statusColor }
                          ]}
                        >
                          {item.connected ? 'Connected' : 'Not Connected'}
                        </Text>
                      </View>
                    </View>

                    <Text
                      numberOfLines={2}
                      style={[
                        styles.appDescription,
                        { fontSize: rf(12.8), color: colors.textSecondary }
                      ]}
                    >
                      {item.description}
                    </Text>

                    {accountSummary ? (
                      <Text
                        numberOfLines={1}
                        style={[
                          styles.accountMeta,
                          { fontSize: rf(12), color: isDark ? '#4ADE80' : '#15803D' }
                        ]}
                      >
                        {accountSummary}
                      </Text>
                    ) : null}
                  </View>
                </View>

                <View style={styles.cardFooterRow}>
                  <Text
                    style={[
                      styles.actionCountText,
                      { fontSize: rf(11.5), color: colors.textMuted }
                    ]}
                  >
                    {item.actions.length > 0
                      ? `${item.actions.length} automated ${item.actions.length === 1 ? 'action' : 'actions'}`
                      : item.authType === 'OAUTH2'
                        ? 'OAuth 2.0'
                        : 'API Key'}
                  </Text>

                  {item.connected ? (
                    <Button
                      label="Disconnect"
                      variant="danger"
                      loading={isBusy}
                      disabled={isBusy}
                      onPress={() => handleConfirmDisconnect(item)}
                      style={styles.cardActionButton}
                    />
                  ) : (
                    <Button
                      label={
                        !item.isEnabled
                          ? 'Disabled'
                          : item.authType === 'OAUTH2'
                            ? 'Connect'
                            : 'Add Key'
                      }
                      variant={item.isEnabled ? 'primary' : 'outline'}
                      loading={isBusy}
                      disabled={isBusy || !item.isEnabled}
                      onPress={() => handlePressConnect(item)}
                      style={styles.cardActionButton}
                    />
                  )}
                </View>
              </View>
            );
          }}
        />
      )}

      <ModalSheet
        visible={Boolean(apiModalApp)}
        title={apiModalApp ? `Connect ${apiModalApp.displayName}` : 'Connect App'}
        onClose={() => {
          if (!busyAppKey) {
            setApiModalApp(null);
          }
        }}
        footer={
          <View style={styles.modalFooterRow}>
            <Button
              label="Cancel"
              variant="outline"
              disabled={Boolean(busyAppKey)}
              onPress={() => setApiModalApp(null)}
              style={styles.modalBtnHalf}
            />
            <Button
              label="Connect"
              variant="primary"
              loading={Boolean(busyAppKey)}
              disabled={Boolean(busyAppKey)}
              onPress={() => {
                void handleSubmitApiKey();
              }}
              style={styles.modalBtnHalf}
            />
          </View>
        }
      >
        <View style={styles.modalBody}>
          {apiModalApp ? (
            <Text
              style={[
                styles.modalDesc,
                { fontSize: rf(13), color: colors.textSecondary }
              ]}
            >
              {apiModalApp.description}
            </Text>
          ) : null}

          {modalFields.map((field) => (
            <Input
              key={field.key}
              label={field.label}
              value={apiFieldValues[field.key] ?? ''}
              onChangeText={(text) => {
                setApiFieldError(null);
                setApiFieldValues((prev) => ({
                  ...prev,
                  [field.key]: text
                }));
              }}
              placeholder={field.placeholder ?? ''}
              secureTextEntry={Boolean(field.secret)}
              autoCapitalize="none"
              autoCorrect={false}
            />
          ))}

          {apiFieldError ? (
            <Text style={[styles.modalErrorText, { fontSize: rf(12.5) }]}>
              {apiFieldError}
            </Text>
          ) : null}
        </View>
      </ModalSheet>
    </ScreenWrapper>
  );
}

const styles = StyleSheet.create({
  filterBarContainer: {
    borderBottomWidth: 1,
    paddingTop: 10,
    paddingBottom: 10
  },
  searchWrap: {
    paddingHorizontal: 16
  },
  chipsScrollContent: {
    paddingHorizontal: 16,
    paddingTop: 10,
    gap: 8
  },
  filterChip: {
    borderWidth: 1,
    borderRadius: 999,
    paddingHorizontal: 13,
    paddingVertical: 7
  },
  filterChipText: {
    fontFamily: FONT_FAMILY.semibold
  },
  skeletonWrap: {
    padding: 16,
    gap: 12
  },
  skeletonCard: {
    borderRadius: 16,
    borderWidth: 1,
    padding: 14
  },
  skeletonIcon: {
    width: 44,
    height: 44,
    borderRadius: 12
  },
  skeletonLines: {
    flex: 1,
    gap: 8,
    justifyContent: 'center'
  },
  skeletonLineShort: {
    height: 14,
    width: '45%',
    borderRadius: 6
  },
  skeletonLineLong: {
    height: 12,
    width: '85%',
    borderRadius: 6
  },
  listContent: {
    padding: 16,
    gap: 12,
    paddingBottom: 28
  },
  appCard: {
    borderRadius: 16,
    padding: 14,
    gap: 12
  },
  cardTopRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 12
  },
  appIconBox: {
    width: 44,
    height: 44,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center'
  },
  cardInfoCol: {
    flex: 1,
    gap: 4
  },
  cardTitleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 8
  },
  appTitle: {
    fontFamily: FONT_FAMILY.bold,
    flex: 1
  },
  statusPill: {
    borderRadius: 999,
    paddingHorizontal: 9,
    paddingVertical: 3
  },
  statusPillText: {
    fontFamily: FONT_FAMILY.bold
  },
  appDescription: {
    fontFamily: FONT_FAMILY.regular,
    lineHeight: 18
  },
  accountMeta: {
    fontFamily: FONT_FAMILY.semibold,
    marginTop: 2
  },
  cardFooterRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    borderTopWidth: StyleSheet.hairlineWidth,
    borderTopColor: '#E2E8F0',
    paddingTop: 10,
    gap: 10
  },
  actionCountText: {
    fontFamily: FONT_FAMILY.medium,
    flex: 1
  },
  cardActionButton: {
    minWidth: 112,
    minHeight: 38,
    paddingHorizontal: 14
  },
  modalBody: {
    gap: 12
  },
  modalDesc: {
    fontFamily: FONT_FAMILY.regular,
    lineHeight: 19
  },
  modalErrorText: {
    fontFamily: FONT_FAMILY.medium,
    color: '#DC2626'
  },
  modalFooterRow: {
    flexDirection: 'row',
    gap: 10
  },
  modalBtnHalf: {
    flex: 1
  }
});
