import {
  type NavigationProp,
  type ParamListBase,
  type RouteProp,
  useFocusEffect,
  useNavigation,
  useRoute
} from '@react-navigation/native';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { Landmark, Link2 } from 'lucide-react-native';
import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  AppState,
  FlatList,
  Linking,
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View
} from 'react-native';
import { AppBrandLogo } from '../../components/apps/AppBrandLogo';
import { AppHeader } from '../../components/layout/AppHeader';
import { ScreenWrapper } from '../../components/layout/ScreenWrapper';
import { UpiSetupModal } from '../../components/settings/UpiSetupModal';
import { Button } from '../../components/ui/Button';
import { EmptyState } from '../../components/ui/EmptyState';
import { HeaderRefreshButton } from '../../components/ui/HeaderRefreshButton';
import { Input } from '../../components/ui/Input';
import { ModalSheet } from '../../components/ui/ModalSheet';
import { SearchInput } from '../../components/ui/SearchInput';
import { useDialog } from '../../hooks/useDialog';
import { errorPulse, lightTap, successPulse } from '../../native/haptics';
import { launchOAuthFlow } from '../../native/oauthBrowser';
import { integrationsService } from '../../services/integrationsService';
import { tenantService } from '../../services/tenantService';
import { workflowService } from '../../services/workflowService';
import { useAssistantName } from '../../store/assistantNameStore';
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
import { buildSuggestedAppsForBusiness, isCoreApp } from '../../utils/appSuggestions';

/** Covered by the unified Google Workspace card (Sheets + Calendar + Gmail). */
const GOOGLE_WORKSPACE_KEYS = new Set([
  'google',
  'gmail',
  'google-sheets',
  'google_sheets',
  'google-calendar',
  'google_calendar'
]);

type FilterChipKey =
  | 'SUGGESTIONS'
  | 'CONNECTED'
  | 'ALL'
  | 'META_SOCIAL'
  | 'MESSAGING'
  | 'GOOGLE'
  | 'COMMERCE_CRM';

export interface AppsScreenParams {
  focusAppKey?: string;
  autoConnect?: boolean;
  initialSearch?: string;
  searchTrigger?: number;
}

export interface AppsScreenProps {
  embedded?: boolean;
}

function isPrimaryV1App(item: IntegrationCatalogItem): boolean {
  return isCoreApp(item) || item.connected;
}

const FILTER_CHIPS: Array<{ key: FilterChipKey; label: string }> = [
  { key: 'SUGGESTIONS', label: 'Suggestions' },
  { key: 'ALL', label: 'All' },
  { key: 'CONNECTED', label: 'Connected' }
];

function matchesFilterChip(category: IntegrationCategory, chip: FilterChipKey): boolean {
  switch (chip) {
    case 'SUGGESTIONS':
    case 'CONNECTED':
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

const APP_SEARCH_SYNONYMS: Array<{ triggers: RegExp; keywords: string[] }> = [
  {
    triggers: /\b(payment|payments|gateway|checkout|upi|billing|invoice)\b/i,
    keywords: ['payment', 'payments', 'gateway', 'checkout', 'billing', 'invoice']
  },
  {
    triggers: /\b(call|calls|calling|voice|phone|telephony|ivr)\b/i,
    keywords: ['call', 'calls', 'calling', 'voice', 'phone', 'telephony']
  },
  {
    triggers: /\b(email|mail|smtp|newsletter|inbox)\b/i,
    keywords: ['email', 'mail', 'smtp', 'newsletter', 'inbox']
  },
  {
    triggers: /\b(crm|deals|pipeline|contacts|leads)\b/i,
    keywords: ['crm', 'deals', 'pipeline', 'contacts', 'leads']
  },
  {
    triggers: /\b(sheet|sheets|spreadsheet|excel|table|database)\b/i,
    keywords: ['sheet', 'sheets', 'spreadsheet', 'database', 'table']
  },
  {
    triggers: /\b(ads|advertising|campaign|marketing|social)\b/i,
    keywords: ['ads', 'advertising', 'campaign', 'marketing', 'social']
  },
  {
    triggers: /\b(store|ecommerce|shop|orders|catalog)\b/i,
    keywords: ['store', 'ecommerce', 'shop', 'orders', 'catalog']
  }
];

function matchesAppSearch(item: IntegrationCatalogItem, rawSearch: string): boolean {
  const normalizedSearch = rawSearch.trim().toLowerCase();
  if (!normalizedSearch) {
    return true;
  }

  const keyLower = item.appKey.toLowerCase();
  const hay = `${keyLower} ${keyLower.replace(/[-_]+/g, ' ')} ${item.displayName.toLowerCase()} ${item.category.toLowerCase()} ${item.description.toLowerCase()}`;
  if (hay.includes(normalizedSearch)) {
    return true;
  }

  for (const group of APP_SEARCH_SYNONYMS) {
    if (group.triggers.test(normalizedSearch) && group.keywords.some((kw) => hay.includes(kw))) {
      return true;
    }
  }

  const tokens = normalizedSearch.split(/[\s,]+/).filter((t) => t.length >= 2);
  if (tokens.length > 1) {
    return tokens.every((t) => hay.includes(t));
  }
  return false;
}

export function AppsScreen({
  embedded = false
}: AppsScreenProps = {}): React.JSX.Element {
  const navigation = useNavigation<NavigationProp<ParamListBase>>();
  const route =
    useRoute<RouteProp<{ Apps: AppsScreenParams | undefined }, 'Apps'>>();
  const queryClient = useQueryClient();
  const activeTenantId = useTenantStore((s) => s.activeTenantId);
  const activeTenant = useTenantStore((s) => s.activeTenant);
  const assistantName = useAssistantName();
  const showToast = useToastStore((s) => s.showToast);
  const dialog = useDialog();
  const { colors, isDark } = useAppTheme();
  const { rf } = useResponsiveScale();

  const focusAppKey = route.params?.focusAppKey;
  const autoConnectRequested = route.params?.autoConnect ?? false;
  const initialSearch = route.params?.initialSearch;
  const searchTrigger = route.params?.searchTrigger;

  const [selectedChip, setSelectedChip] = useState<FilterChipKey>('SUGGESTIONS');
  const [searchQuery, setSearchQuery] = useState(initialSearch ?? '');
  const [busyAppKey, setBusyAppKey] = useState<string | null>(null);
  const [apiModalApp, setApiModalApp] = useState<IntegrationCatalogItem | null>(null);
  const [apiFieldValues, setApiFieldValues] = useState<Record<string, string>>({});
  const [apiFieldError, setApiFieldError] = useState<string | null>(null);
  const [upiModalVisible, setUpiModalVisible] = useState(false);

  const pendingOAuthReturnRef = useRef(false);
  const handledAutoFocusRef = useRef<string | null>(null);

  const catalogQuery = useQuery({
    queryKey: ['integrations-catalog', activeTenantId],
    queryFn: () => integrationsService.listCatalog(),
    enabled: Boolean(activeTenantId)
  });

  const googleStatusQuery = useQuery({
    queryKey: ['google-workspace-status', activeTenantId],
    queryFn: () => integrationsService.getGoogleStatus(),
    enabled: Boolean(activeTenantId),
    staleTime: 15000
  });

  const upiQuery = useQuery({
    queryKey: ['upi-config', activeTenantId],
    queryFn: () => tenantService.getUpiConfig(),
    enabled: Boolean(activeTenantId),
    staleTime: 20000
  });

  const blueprintQuery = useQuery({
    queryKey: ['blueprint', activeTenantId],
    queryFn: () => workflowService.getBlueprint(),
    enabled: Boolean(activeTenantId),
    staleTime: 60000
  });

  const invalidateIntegrationQueries = useCallback(async () => {
    await Promise.all([
      queryClient.invalidateQueries({ queryKey: ['blueprint', activeTenantId] }),
      queryClient.invalidateQueries({ queryKey: ['workflows', activeTenantId] }),
      queryClient.invalidateQueries({
        queryKey: ['integrations-catalog', activeTenantId]
      }),
      queryClient.invalidateQueries({
        queryKey: ['google-workspace-status', activeTenantId]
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

  const apps = useMemo(
    () =>
      (catalogQuery.data ?? []).filter(
        (item) =>
          !GOOGLE_WORKSPACE_KEYS.has(item.appKey) &&
          (item.connected ||
            (item.isEnabled && (item.hasPlatformCredentials || item.authType !== 'OAUTH2')))
      ),
    [catalogQuery.data]
  );

  const googleConnected = Boolean(googleStatusQuery.data?.connected);
  const googleEmail = googleStatusQuery.data?.email ?? null;
  const businessApps = useMemo(() => {
    const essentialOnly = apps.filter(
      (item) =>
        item.connected ||
        isCoreApp(item) ||
        (focusAppKey ? item.appKey === focusAppKey : false)
    );
    if (essentialOnly.length > 0) {
      return essentialOnly;
    }
    return apps.slice(0, 12);
  }, [apps, focusAppKey]);

  const connectedCount = useMemo(
    () => apps.filter((item) => item.connected).length + (googleConnected ? 1 : 0),
    [apps, googleConnected]
  );

  const visibleFilterChips = useMemo(
    () =>
      FILTER_CHIPS.filter((chip) => {
        if (chip.key === 'SUGGESTIONS' || chip.key === 'CONNECTED' || chip.key === 'ALL') {
          return true;
        }
        return businessApps.some((item) => matchesFilterChip(item.category, chip.key));
      }),
    [businessApps]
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
        const redirectPath =
          res.redirectPath ??
          (GOOGLE_WORKSPACE_KEYS.has(item.appKey) || res.appKey === 'google'
            ? 'oauth-callback'
            : 'oauth/callback');
        pendingOAuthReturnRef.current = true;
        const result = await launchOAuthFlow(authUrl, redirectPath);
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

  const handleConnectGoogleWorkspace = useCallback(async () => {
    lightTap();
    setBusyAppKey('google');
    try {
      const res = await integrationsService.connectGoogle();
      if (res.mode !== 'OAUTH_REDIRECT') {
        successPulse();
        await invalidateIntegrationQueries();
        showToast({ type: 'success', message: 'Google Workspace connected' });
        return;
      }
      const authUrl = res.authUrl || res.authorizationUrl;
      pendingOAuthReturnRef.current = true;
      const result = await launchOAuthFlow(authUrl, res.redirectPath ?? 'oauth-callback');
      pendingOAuthReturnRef.current = false;
      await invalidateIntegrationQueries();
      if (result.status === 'connected') {
        successPulse();
        showToast({
          type: 'success',
          message: 'Google Workspace connected — Sheets, Calendar & Gmail unlocked'
        });
      } else if (result.status === 'error') {
        errorPulse();
        showToast({
          type: 'error',
          message: result.reason ?? 'Unable to connect Google Workspace'
        });
      }
    } catch (error) {
      pendingOAuthReturnRef.current = false;
      errorPulse();
      showToast({
        type: 'error',
        message:
          error instanceof Error ? error.message : 'Failed to start Google Workspace connection'
      });
    } finally {
      setBusyAppKey(null);
    }
  }, [invalidateIntegrationQueries, showToast]);

  const handleDisconnectGoogleWorkspace = useCallback(() => {
    lightTap();
    dialog.show({
      title: 'Disconnect Google Workspace?',
      message: `${assistantName} will stop Sheets sync, Calendar bookings, and Gmail send until reconnected.`,
      variant: 'danger',
      confirmLabel: 'Disconnect',
      cancelLabel: 'Cancel',
      confirmVariant: 'danger',
      onConfirm: () => {
        void (async () => {
          setBusyAppKey('google');
          try {
            await integrationsService.disconnectGoogle();
            successPulse();
            await invalidateIntegrationQueries();
            showToast({ type: 'info', message: 'Google Workspace disconnected' });
          } catch (error) {
            errorPulse();
            showToast({
              type: 'error',
              message:
                error instanceof Error ? error.message : 'Failed to disconnect Google Workspace'
            });
          } finally {
            setBusyAppKey(null);
          }
        })();
      }
    });
  }, [assistantName, dialog, invalidateIntegrationQueries, showToast]);

  const handleAutoCreate = useCallback(
    async (item: IntegrationCatalogItem) => {
      lightTap();
      setBusyAppKey(item.appKey);
      try {
        const res = await integrationsService.autoCreateApp(item.appKey);
        successPulse();
        await invalidateIntegrationQueries();
        showToast({ type: 'success', message: `${res.accountLabel} is on` });
      } catch (error) {
        errorPulse();
        showToast({
          type: 'error',
          message: error instanceof Error ? error.message : `Unable to enable ${item.displayName}`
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
    if (initialSearch && initialSearch.trim().length > 0) {
      setSelectedChip('ALL');
      setSearchQuery(initialSearch.trim());
    }
  }, [initialSearch, searchTrigger]);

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
    dialog.show({
      title: `Disconnect ${item.displayName}?`,
      message: `${assistantName} will stop running automated ${item.displayName} actions until reconnected.`,
      variant: 'danger',
      confirmLabel: 'Disconnect',
      cancelLabel: 'Cancel',
      confirmVariant: 'danger',
      onConfirm: () => {
        void handleDisconnectApp(item);
      }
    });
  };

  const handleDisconnectApp = async (
    item: IntegrationCatalogItem
  ): Promise<void> => {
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
  };

  const blueprintAppKeys = useMemo(
    () => (blueprintQuery.data?.apps ?? []).map((app) => app.appKey),
    [blueprintQuery.data?.apps]
  );

  const suggestedApps = useMemo(
    () => buildSuggestedAppsForBusiness(businessApps, activeTenant, blueprintAppKeys),
    [activeTenant, blueprintAppKeys, businessApps]
  );

  const growthStackApps = useMemo(() => {
    const seen = new Set<string>();
    const merged: IntegrationCatalogItem[] = [];
    const pushUnique = (item: IntegrationCatalogItem) => {
      if (!seen.has(item.appKey)) {
        seen.add(item.appKey);
        merged.push(item);
      }
    };
    businessApps.filter(isCoreApp).forEach(pushUnique);
    businessApps.filter((item) => item.connected).forEach(pushUnique);
    suggestedApps.forEach(pushUnique);
    return merged;
  }, [businessApps, suggestedApps]);

  const filteredApps = useMemo(() => {
    const trimmedSearch = searchQuery.trim();
    let baseList: IntegrationCatalogItem[];

    if (trimmedSearch) {
      const searchPool =
        selectedChip === 'CONNECTED'
          ? apps.filter((item) => item.connected)
          : selectedChip === 'ALL' || selectedChip === 'SUGGESTIONS'
            ? apps
            : apps.filter((item) => matchesFilterChip(item.category, selectedChip));
      baseList = searchPool.filter((item) => matchesAppSearch(item, trimmedSearch));
    } else if (selectedChip === 'CONNECTED') {
      baseList = apps.filter((item) => item.connected);
    } else if (selectedChip === 'SUGGESTIONS') {
      baseList =
        focusAppKey && !isCoreApp(apps.find((item) => item.appKey === focusAppKey))
          ? growthStackApps
          : growthStackApps.filter(isPrimaryV1App);
    } else if (selectedChip === 'ALL') {
      baseList = apps;
    } else {
      baseList = businessApps.filter((item) => matchesFilterChip(item.category, selectedChip));
    }

    const coreRank = (k: string) => (k === 'meta_ads' ? 0 : k === 'whatsapp' ? 1 : 2);
    return [...baseList].sort((a, b) => {
      if (focusAppKey) {
        if (a.appKey === focusAppKey) return -1;
        if (b.appKey === focusAppKey) return 1;
      }
      const cDiff = coreRank(a.appKey) - coreRank(b.appKey);
      if (cDiff !== 0) {
        return cDiff;
      }
      if (a.connected !== b.connected) {
        return a.connected ? -1 : 1;
      }
      if (Boolean(a.isSuggested) !== Boolean(b.isSuggested)) {
        return a.isSuggested ? -1 : 1;
      }
      if (a.isSuggested && b.isSuggested) {
        return (a.suggestionRank ?? 999) - (b.suggestionRank ?? 999);
      }
      return 0;
    });
  }, [apps, businessApps, focusAppKey, growthStackApps, searchQuery, selectedChip]);

  const cardBg = isDark ? colors.surface : '#FFFFFF';
  const subtleBorder = isDark ? '#27272A' : '#E2E8F0';
  const subtitleText = catalogQuery.isLoading
    ? 'Loading connected apps...'
    : `${connectedCount} of ${apps.length + 1} Apps Connected`;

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
            placeholder="Search Meta Ads or WhatsApp..."
          />
        </View>

        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={styles.chipsScrollContent}
        >
          {visibleFilterChips.map((chip) => {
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
                  {chip.key === 'CONNECTED' ? `Connected (${connectedCount})` : chip.label}
                </Text>
              </TouchableOpacity>
            );
          })}
        </ScrollView>
      </View>

      {catalogQuery.isLoading ? (
        <View style={styles.skeletonWrap}>
          {[0, 1, 2, 3, 4].map((idx) => (
            <View
              key={idx}
              style={[
                styles.skeletonCard,
                { backgroundColor: cardBg, borderColor: subtleBorder }
              ]}
            >
              <View style={styles.appRow}>
                <View
                  style={[
                    styles.skeletonIcon,
                    { backgroundColor: isDark ? '#27272A' : '#E2E8F0' }
                  ]}
                />
                <View
                  style={[
                    styles.skeletonLineShort,
                    { backgroundColor: isDark ? '#27272A' : '#E2E8F0' }
                  ]}
                />
                <View
                  style={[
                    styles.skeletonBtn,
                    { backgroundColor: isDark ? '#27272A' : '#E2E8F0' }
                  ]}
                />
              </View>
            </View>
          ))}
        </View>
      ) : (
        <FlatList
          data={filteredApps}
          keyExtractor={(item) => item.appKey}
          contentContainerStyle={styles.listContent}
          ListHeaderComponent={
            !searchQuery.trim() &&
              (selectedChip === 'SUGGESTIONS' || selectedChip === 'CONNECTED' || selectedChip === 'ALL') ? (
              <View style={styles.headerBlock}>
                {(selectedChip === 'SUGGESTIONS' ||
                  selectedChip === 'ALL' ||
                  (selectedChip === 'CONNECTED' && googleConnected)) && (
                  <View
                    style={[
                      styles.appCard,
                      !isDark && CARD_ELEVATION,
                      {
                        backgroundColor: cardBg,
                        borderColor: googleConnected ? '#16A34A' : subtleBorder,
                        borderWidth: 1
                      }
                    ]}
                  >
                    <View style={styles.appRow}>
                      <AppBrandLogo
                        appKey="google"
                        category="PRODUCTIVITY"
                        isDark={isDark}
                      />
                      <View style={styles.appTitleCol}>
                        <Text
                          numberOfLines={1}
                          style={[
                            styles.appTitle,
                            { fontSize: rf(15.5), color: colors.textPrimary }
                          ]}
                        >
                          Google Workspace
                        </Text>
                        {googleConnected ? (
                          <View
                            style={[
                              styles.connectedBadge,
                              { backgroundColor: isDark ? '#14532D' : '#DCFCE7' }
                            ]}
                          >
                            <Text
                              numberOfLines={1}
                              style={[
                                styles.connectedBadgeText,
                                {
                                  fontSize: rf(11),
                                  color: isDark ? '#86EFAC' : '#15803D'
                                }
                              ]}
                            >
                              {googleEmail
                                ? `Connected · ${googleEmail}`
                                : 'Connected · Sheets, Calendar & Gmail'}
                            </Text>
                          </View>
                        ) : (
                          <Text
                            numberOfLines={2}
                            style={[
                              styles.upiHintText,
                              { fontSize: rf(11.8), color: colors.textSecondary }
                            ]}
                          >
                            Sheets, Calendar &amp; Gmail — one tap unlocks all three
                          </Text>
                        )}
                      </View>
                      {googleConnected ? (
                        <Button
                          label="Disconnect"
                          variant="danger"
                          loading={busyAppKey === 'google'}
                          disabled={busyAppKey === 'google'}
                          onPress={handleDisconnectGoogleWorkspace}
                          style={styles.cardActionButton}
                        />
                      ) : (
                        <Button
                          label="Connect"
                          variant="primary"
                          loading={busyAppKey === 'google'}
                          disabled={busyAppKey === 'google'}
                          onPress={() => {
                            void handleConnectGoogleWorkspace();
                          }}
                          style={styles.cardActionButton}
                        />
                      )}
                    </View>
                  </View>
                )}

                {(selectedChip === 'SUGGESTIONS' || selectedChip === 'CONNECTED') && (
                <View
                  style={[
                    styles.appCard,
                    !isDark && CARD_ELEVATION,
                    {
                      backgroundColor: cardBg,
                      borderColor: upiQuery.data?.isConfigured ? '#16A34A' : subtleBorder,
                      borderWidth: 1
                    }
                  ]}
                >
                  <View style={styles.appRow}>
                    <View
                      style={[
                        styles.upiIconBox,
                        { backgroundColor: isDark ? '#172554' : '#EFF6FF' }
                      ]}
                    >
                      <Landmark size={20} strokeWidth={2.1} color="#0052CC" />
                    </View>
                    <View style={styles.appTitleCol}>
                      <Text
                        numberOfLines={1}
                        style={[
                          styles.appTitle,
                          { fontSize: rf(15.5), color: colors.textPrimary }
                        ]}
                      >
                        UPI ID &amp; Bank Account
                      </Text>
                      {upiQuery.data?.isConfigured ? (
                        <View
                          style={[
                            styles.connectedBadge,
                            { backgroundColor: isDark ? '#14532D' : '#DCFCE7' }
                          ]}
                        >
                          <Text
                            numberOfLines={1}
                            style={[
                              styles.connectedBadgeText,
                              {
                                fontSize: rf(11),
                                color: isDark ? '#86EFAC' : '#15803D'
                              }
                            ]}
                          >
                            {[
                              upiQuery.data.upiId,
                              upiQuery.data.bankName
                                ? `${upiQuery.data.bankName}${upiQuery.data.bankAccountNumber ? ` ••••${upiQuery.data.bankAccountNumber.slice(-4)}` : ''}`
                                : null
                            ]
                              .filter(Boolean)
                              .join(' · ') || 'Configured'}
                          </Text>
                        </View>
                      ) : (
                        <Text
                          numberOfLines={1}
                          style={[
                            styles.upiHintText,
                            { fontSize: rf(11.8), color: colors.textSecondary }
                          ]}
                        >
                          Receive direct UPI &amp; bank payments from bills
                        </Text>
                      )}
                    </View>
                    <Button
                      label={upiQuery.data?.isConfigured ? 'Edit' : 'Add'}
                      variant={upiQuery.data?.isConfigured ? 'outline' : 'primary'}
                      onPress={() => {
                        lightTap();
                        setUpiModalVisible(true);
                      }}
                      style={styles.cardActionButton}
                    />
                  </View>
                </View>
                )}
              </View>
            ) : undefined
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
            const isBusy = busyAppKey === item.appKey;
            const isFocusedCard = focusAppKey === item.appKey;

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
                <View style={styles.appRow}>
                  <AppBrandLogo
                    appKey={item.appKey}
                    category={item.category}
                    logoUrl={item.logoUrl}
                    isDark={isDark}
                  />

                    <View style={styles.appTitleCol}>
                      <Text
                        numberOfLines={1}
                        style={[
                          styles.appTitle,
                          { fontSize: rf(15.5), color: colors.textPrimary }
                        ]}
                      >
                        {item.displayName}
                      </Text>
                      {item.connected ? (
                        <View
                          style={[
                            styles.connectedBadge,
                            {
                              backgroundColor: isDark ? '#14532D' : '#DCFCE7'
                            }
                          ]}
                        >
                          <Text
                            numberOfLines={1}
                            style={[
                              styles.connectedBadgeText,
                              {
                                fontSize: rf(11),
                                color: isDark ? '#86EFAC' : '#15803D'
                              }
                            ]}
                          >
                            {item.accountLabel ? `Connected • ${item.accountLabel}` : 'Connected'}
                          </Text>
                        </View>
                      ) : (
                        <Text
                          numberOfLines={1}
                          style={[
                            styles.upiHintText,
                            { fontSize: rf(11.5), color: colors.textSecondary }
                          ]}
                        >
                          {item.tagline ??
                            (isCoreApp(item)
                              ? 'Primary v1.0 Growth Stack'
                              : 'Secondary integration · More coming in v2')}
                        </Text>
                      )}
                    </View>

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
                      label={!item.isEnabled ? 'Disabled' : item.supportsAutoCreate ? 'Own key' : 'Connect'}
                      variant={item.isEnabled && !item.supportsAutoCreate ? 'primary' : 'outline'}
                      loading={isBusy && !item.supportsAutoCreate}
                      disabled={isBusy || !item.isEnabled}
                      onPress={() => handlePressConnect(item)}
                      style={styles.cardActionButton}
                    />
                  )}
                </View>
                {!item.connected && item.supportsAutoCreate && item.isEnabled ? (
                  <Button
                    label="Enable Managed AI Calling"
                    variant="primary"
                    loading={isBusy}
                    disabled={isBusy}
                    onPress={() => {
                      void handleAutoCreate(item);
                    }}
                    style={styles.managedButton}
                  />
                ) : null}
              </View>
            );
          }}
        />
      )}

      <UpiSetupModal
        visible={upiModalVisible}
        initialUpiId={upiQuery.data?.upiId}
        initialPayeeName={upiQuery.data?.upiPayeeName}
        initialBankName={upiQuery.data?.bankName}
        initialBankAccountHolder={upiQuery.data?.bankAccountHolder}
        initialBankAccountNumber={upiQuery.data?.bankAccountNumber}
        initialBankIfscCode={upiQuery.data?.bankIfscCode}
        onClose={() => setUpiModalVisible(false)}
      />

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
    paddingHorizontal: 14,
    paddingVertical: 12
  },
  skeletonIcon: {
    width: 42,
    height: 42,
    borderRadius: 12
  },
  skeletonLineShort: {
    flex: 1,
    height: 15,
    borderRadius: 6
  },
  skeletonBtn: {
    width: 102,
    height: 38,
    borderRadius: 999
  },
  listContent: {
    padding: 16,
    gap: 10,
    paddingBottom: 28
  },
  headerBlock: {
    gap: 10
  },
  upiIconBox: {
    width: 42,
    height: 42,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center'
  },
  upiHintText: {
    fontFamily: FONT_FAMILY.regular
  },
  appCard: {
    borderRadius: 16,
    paddingHorizontal: 14,
    paddingVertical: 12
  },
  appRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12
  },
  appTitleCol: {
    flex: 1,
    gap: 3
  },
  appTitle: {
    fontFamily: FONT_FAMILY.bold
  },
  connectedBadge: {
    alignSelf: 'flex-start',
    borderRadius: 999,
    paddingHorizontal: 8,
    paddingVertical: 2
  },
  connectedBadgeText: {
    fontFamily: FONT_FAMILY.semibold
  },
  cardActionButton: {
    minWidth: 102,
    minHeight: 38,
    paddingHorizontal: 14,
    flexShrink: 0
  },
  managedButton: {
    marginTop: 12,
    minHeight: 42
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
