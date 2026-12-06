import { useNavigation } from '@react-navigation/native';
import type { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import {
  ChevronDown,
  ChevronRight,
  FileSpreadsheet,
  FileText,
  Home,
  IndianRupee,
  Link2,
  Megaphone,
  MessageCircle,
  Plus,
  Settings,
  X
} from 'lucide-react-native';
import React, { useEffect, useRef, useState } from 'react';
import {
  ActivityIndicator,
  Animated,
  Dimensions,
  Modal,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { errorPulse, lightTap, successPulse } from '../../native/haptics';
import { launchOAuthFlow } from '../../native/oauthBrowser';
import type { AppStackParamList } from '../../navigation/navigationTypes';
import { knowledgeService } from '../../services/knowledgeService';
import { tenantService } from '../../services/tenantService';
import { useAuthStore } from '../../store/authStore';
import { useSidebarStore } from '../../store/sidebarStore';
import { useTenantStore } from '../../store/tenantStore';
import { useToastStore } from '../../store/toastStore';
import type { OAuthProvider } from '../../types/tenant.types';
import { WorkspaceSwitcherSheet } from '../settings/WorkspaceSwitcherSheet';
import { UpiSetupModal } from '../settings/UpiSetupModal';
import { Avatar } from '../ui/Avatar';
import { JeenuAvatar } from '../ui/JeenuAvatar';

const DRAWER_WIDTH = Math.min(316, Math.round(Dimensions.get('window').width * 0.84));

const CONNECTED_APP_DEFS: Array<{
  provider: OAuthProvider;
  label: string;
  subtitle: string;
  bgClass: string;
  iconColor: string;
}> = [
  {
    provider: 'WHATSAPP_CLOUD',
    label: 'WhatsApp Business',
    subtitle: 'Replies, PDF bills & alerts',
    bgClass: 'bg-[#ECFDF5]',
    iconColor: '#16A34A'
  },
  {
    provider: 'META_ADS',
    label: 'Meta Ads',
    subtitle: 'FB & IG instant leads',
    bgClass: 'bg-[#EFF6FF]',
    iconColor: '#2563EB'
  }
];

function renderDrawerAppIcon(provider: OAuthProvider, color: string): React.JSX.Element {
  switch (provider) {
    case 'WHATSAPP_CLOUD':
      return <MessageCircle size={15} strokeWidth={2} color={color} />;
    case 'META_ADS':
      return <Megaphone size={15} strokeWidth={2} color={color} />;
  }
}

export function LeftAgentDrawer(): React.JSX.Element {
  const insets = useSafeAreaInsets();
  const queryClient = useQueryClient();
  const navigation = useNavigation<NativeStackNavigationProp<AppStackParamList>>();
  const showToast = useToastStore((s) => s.showToast);

  const isOpen = useSidebarStore((s) => s.isOpen);
  const closeSidebar = useSidebarStore((s) => s.closeSidebar);

  const profile = useAuthStore((s) => s.profile);
  const activeTenantId = useTenantStore((s) => s.activeTenantId);
  const activeTenant = useTenantStore((s) => s.activeTenant);

  const [docsExpanded, setDocsExpanded] = useState(true);
  const [busyProvider, setBusyProvider] = useState<OAuthProvider | null>(null);
  const [switcherOpen, setSwitcherOpen] = useState(false);
  const [upiModalOpen, setUpiModalOpen] = useState(false);

  const slideX = useRef(new Animated.Value(-DRAWER_WIDTH)).current;

  useEffect(() => {
    Animated.timing(slideX, {
      toValue: isOpen ? 0 : -DRAWER_WIDTH,
      duration: 210,
      useNativeDriver: true
    }).start();
  }, [isOpen, slideX]);

  const docsQuery = useQuery({
    queryKey: ['knowledge-documents', activeTenantId],
    queryFn: () => knowledgeService.listDocuments(),
    enabled: Boolean(activeTenantId) && isOpen,
    staleTime: 20000
  });

  const oauthQuery = useQuery({
    queryKey: ['oauth-connections', activeTenantId],
    queryFn: () => tenantService.getOAuthConnections(),
    enabled: Boolean(activeTenantId) && isOpen,
    staleTime: 15000
  });

  const upiQuery = useQuery({
    queryKey: ['upi-config', activeTenantId],
    queryFn: () => tenantService.getUpiConfig(),
    enabled: Boolean(activeTenantId) && isOpen,
    staleTime: 15000
  });

  const whatsappQuery = useQuery({
    queryKey: ['whatsapp-connection', activeTenantId],
    queryFn: () => tenantService.getWhatsAppConnection(),
    enabled: Boolean(activeTenantId) && isOpen,
    staleTime: 15000
  });

  const documents = docsQuery.data?.items ?? [];
  const connectionMap = new Map(
    (oauthQuery.data ?? []).map((conn) => [conn.provider, conn])
  );

  const handleOpenKnowledgeBase = (): void => {
    lightTap();
    closeSidebar();
    navigation.navigate('KnowledgeBase');
  };

  const handlePressApp = async (
    provider: OAuthProvider,
    isConnected: boolean
  ): Promise<void> => {
    lightTap();
    if (isConnected) {
      closeSidebar();
      navigation.navigate('OAuthConnections', { provider });
      return;
    }
    if (busyProvider) {
      return;
    }
    setBusyProvider(provider);
    try {
      const authResult =
        provider === 'WHATSAPP_CLOUD'
          ? await tenantService.getWhatsAppConnectUrl()
          : await tenantService.getOAuthUrl(provider);
      const authorizationUrl = authResult.authorizationUrl;
      const result = await launchOAuthFlow(
        authorizationUrl,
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
              ? 'WhatsApp Business connected'
              : `${provider} connected`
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
      showToast({
        type: 'error',
        message: error instanceof Error ? error.message : 'Unable to start connection'
      });
    } finally {
      setBusyProvider(null);
    }
  };

  const handleOpenProfile = (): void => {
    lightTap();
    closeSidebar();
    navigation.navigate('MainTabs', { screen: 'ProfileTab' });
  };

  return (
    <>
      <Modal
        visible={isOpen}
        transparent
        animationType="fade"
        statusBarTranslucent
        onRequestClose={closeSidebar}
      >
        <View className="flex-1 flex-row">
          <Animated.View
            style={{
              width: DRAWER_WIDTH,
              paddingTop: Math.max(insets.top, 12),
              transform: [{ translateX: slideX }],
              borderRightWidth: StyleSheet.hairlineWidth,
              borderRightColor: '#E2E8F0'
            }}
            className="h-full bg-[#F8FAFC]"
          >
            <View className="flex-row items-center justify-between border-b border-[#E2E8F0] bg-white px-4 pb-3">
              <Pressable
                onPress={() => {
                  lightTap();
                  closeSidebar();
                  setSwitcherOpen(true);
                }}
                className="flex-1 flex-row items-center gap-2.5 pr-2"
                accessibilityRole="button"
              >
                <JeenuAvatar size="sm" />
                <View className="flex-shrink">
                  <View className="flex-row items-center gap-1">
                    <Text
                      style={{ fontSize: 15.5, fontWeight: '700', letterSpacing: -0.2 }}
                      className="text-[#0F172A]"
                    >
                      Jeenu Agent
                    </Text>
                    <ChevronDown size={14} strokeWidth={2} color="#64748B" />
                  </View>
                  <Text
                    numberOfLines={1}
                    style={{ fontSize: 11.5 }}
                    className="text-[#64748B]"
                  >
                    {activeTenant?.businessName ?? 'Workspace'}
                  </Text>
                </View>
              </Pressable>

              <Pressable
                onPress={() => {
                  lightTap();
                  closeSidebar();
                }}
                hitSlop={8}
                className="h-9 w-9 items-center justify-center rounded-full border border-[#E2E8F0] bg-[#F8FAFC]"
                accessibilityRole="button"
                accessibilityLabel="Close drawer"
              >
                <X size={16} strokeWidth={2} color="#0F172A" />
              </Pressable>
            </View>

            <ScrollView
              className="flex-1"
              contentContainerClassName="gap-4 px-3.5 py-4"
              showsVerticalScrollIndicator={false}
            >
              <Pressable
                onPress={() => {
                  lightTap();
                  closeSidebar();
                  navigation.navigate('MainTabs', { screen: 'HomeTab' });
                }}
                style={({ pressed }) => (pressed ? { opacity: 0.78 } : undefined)}
                className="flex-row items-center gap-3 rounded-2xl border border-[#E2E8F0] bg-white px-3.5 py-3"
                accessibilityRole="button"
                accessibilityLabel="Go to Home"
              >
                <View className="h-8 w-8 items-center justify-center rounded-xl bg-[#EFF6FF]">
                  <Home size={16} strokeWidth={2} color="#2563EB" />
                </View>
                <Text style={{ fontSize: 14, fontWeight: '700' }} className="flex-1 text-[#0F172A]">
                  Home
                </Text>
                <ChevronRight size={16} color="#94A3B8" />
              </Pressable>

              <View className="overflow-hidden rounded-2xl border border-[#E2E8F0] bg-white">
                <Pressable
                  onPress={() => {
                    lightTap();
                    setDocsExpanded((prev) => !prev);
                  }}
                  className="flex-row items-center justify-between px-3.5 py-3"
                  accessibilityRole="button"
                >
                  <View className="flex-1 flex-row items-center gap-2">
                    <FileSpreadsheet size={16} strokeWidth={2} color="#2563EB" />
                    <Text style={{ fontSize: 13.5, fontWeight: '700' }} className="text-[#0F172A]">
                      Business Documents
                    </Text>
                    <View className="rounded-full bg-[#EFF6FF] px-2 py-0.5">
                      <Text
                        style={{
                          fontSize: 11,
                          fontWeight: '700',
                          fontVariant: ['tabular-nums']
                        }}
                        className="text-[#2563EB]"
                      >
                        {documents.length}
                      </Text>
                    </View>
                  </View>
                  {docsExpanded ? (
                    <ChevronDown size={16} color="#64748B" />
                  ) : (
                    <ChevronRight size={16} color="#64748B" />
                  )}
                </Pressable>

                {docsExpanded ? (
                  <View className="gap-2 border-t border-[#E2E8F0] px-3.5 py-3">
                    {docsQuery.isLoading ? (
                      <ActivityIndicator size="small" color="#2563EB" />
                    ) : documents.length === 0 ? (
                      <Text style={{ fontSize: 12, lineHeight: 17 }} className="text-[#64748B]">
                        Upload PDF catalogs, Excel sheets (.xlsx/.csv), and Price Lists so Jeenu can quote prices accurately.
                      </Text>
                    ) : (
                      documents.slice(0, 4).map((doc) => {
                        const ready = doc.status === 'READY';
                        return (
                          <Pressable
                            key={doc.id}
                            onPress={handleOpenKnowledgeBase}
                            className="flex-row items-center justify-between rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] px-2.5 py-2"
                            accessibilityRole="button"
                          >
                            <View className="flex-1 flex-row items-center gap-2 pr-2">
                              <FileText size={14} strokeWidth={2} color="#475569" />
                              <View className="flex-1">
                                <Text
                                  numberOfLines={1}
                                  style={{ fontSize: 12.5, fontWeight: '600' }}
                                  className="text-[#0F172A]"
                                >
                                  {doc.title}
                                </Text>
                                <Text style={{ fontSize: 10.5 }} className="text-[#64748B]">
                                  {doc.docType.replace('_', ' ')}
                                </Text>
                              </View>
                            </View>
                            <View
                              className={`rounded-full px-2 py-0.5 ${
                                ready ? 'bg-[#ECFDF5]' : 'bg-[#EFF6FF]'
                              }`}
                            >
                              <Text
                                style={{ fontSize: 10, fontWeight: '700' }}
                                className={ready ? 'text-[#16A34A]' : 'text-[#2563EB]'}
                              >
                                {doc.status}
                              </Text>
                            </View>
                          </Pressable>
                        );
                      })
                    )}

                    <Pressable
                      onPress={handleOpenKnowledgeBase}
                      className="min-h-[38px] flex-row items-center justify-center gap-1.5 rounded-xl border border-[#BFDBFE] bg-[#EFF6FF] px-3"
                      accessibilityRole="button"
                    >
                      <Plus size={14} strokeWidth={2.2} color="#2563EB" />
                      <Text style={{ fontSize: 12, fontWeight: '600' }} className="text-[#2563EB]">
                        Upload PDF / Excel / Price List
                      </Text>
                    </Pressable>
                  </View>
                ) : null}
              </View>

              <View className="overflow-hidden rounded-2xl border border-[#E2E8F0] bg-white">
                <View className="flex-row items-center justify-between border-b border-[#E2E8F0] px-3.5 py-3">
                  <View className="flex-row items-center gap-2">
                    <Link2 size={16} strokeWidth={2} color="#16A34A" />
                    <Text style={{ fontSize: 13.5, fontWeight: '700' }} className="text-[#0F172A]">
                      Connected Apps
                    </Text>
                  </View>
                  <Pressable
                    onPress={() => {
                      lightTap();
                      closeSidebar();
                      navigation.navigate('OAuthConnections');
                    }}
                    accessibilityRole="button"
                  >
                    <Text style={{ fontSize: 11.5, fontWeight: '600' }} className="text-[#2563EB]">
                      Manage
                    </Text>
                  </Pressable>
                </View>

                <View className="gap-2 p-3">
                  {CONNECTED_APP_DEFS.map((item) => {
                    const conn = connectionMap.get(item.provider);
                    const isWa = item.provider === 'WHATSAPP_CLOUD';
                    const isConnected = isWa
                      ? whatsappQuery.data?.status === 'CONNECTED' || conn?.status === 'CONNECTED'
                      : conn?.status === 'CONNECTED';
                    const displaySubtitle = isWa
                      ? whatsappQuery.data?.displayPhoneNumber ??
                        conn?.externalAccountId ??
                        item.subtitle
                      : conn?.externalAccountId ?? item.subtitle;
                    const isBusy = busyProvider === item.provider;

                    return (
                      <Pressable
                        key={item.provider}
                        onPress={() => void handlePressApp(item.provider, isConnected)}
                        disabled={Boolean(busyProvider)}
                        className="flex-row items-center justify-between rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] px-2.5 py-2"
                        accessibilityRole="button"
                      >
                        <View className="flex-1 flex-row items-center gap-2.5 pr-2">
                          <View
                            className={`h-8 w-8 items-center justify-center rounded-xl ${item.bgClass}`}
                          >
                            {renderDrawerAppIcon(item.provider, item.iconColor)}
                          </View>
                          <View className="flex-1">
                            <Text
                              numberOfLines={1}
                              style={{ fontSize: 13, fontWeight: '600' }}
                              className="text-[#0F172A]"
                            >
                              {item.label}
                            </Text>
                            <Text numberOfLines={1} style={{ fontSize: 11 }} className="text-[#64748B]">
                              {displaySubtitle}
                            </Text>
                          </View>
                        </View>

                        {isBusy ? (
                          <ActivityIndicator size="small" color="#2563EB" />
                        ) : (
                          <View
                            className={`rounded-full px-2.5 py-1 ${
                              isConnected ? 'bg-[#ECFDF5]' : 'bg-[#EFF6FF]'
                            }`}
                          >
                            <Text
                              style={{ fontSize: 11, fontWeight: '700' }}
                              className={isConnected ? 'text-[#16A34A]' : 'text-[#2563EB]'}
                            >
                              {isConnected ? 'Connected' : 'Connect'}
                            </Text>
                          </View>
                        )}
                      </Pressable>
                    );
                  })}

                  <Pressable
                    onPress={() => {
                      lightTap();
                      setUpiModalOpen(true);
                    }}
                    className="flex-row items-center justify-between rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] px-2.5 py-2"
                    accessibilityRole="button"
                  >
                    <View className="flex-1 flex-row items-center gap-2.5 pr-2">
                      <View className="h-8 w-8 items-center justify-center rounded-xl bg-[#ECFDF5]">
                        <IndianRupee size={15} strokeWidth={2} color="#16A34A" />
                      </View>
                      <View className="flex-1">
                        <Text
                          numberOfLines={1}
                          style={{ fontSize: 13, fontWeight: '600' }}
                          className="text-[#0F172A]"
                        >
                          Direct UPI ID
                        </Text>
                        <Text numberOfLines={1} style={{ fontSize: 11 }} className="text-[#64748B]">
                          {upiQuery.data?.upiId ?? 'Zero-fee customer payments'}
                        </Text>
                      </View>
                    </View>

                    <View
                      className={`rounded-full px-2.5 py-1 ${
                        upiQuery.data?.isConfigured ? 'bg-[#ECFDF5]' : 'bg-[#EFF6FF]'
                      }`}
                    >
                      <Text
                        style={{ fontSize: 11, fontWeight: '700' }}
                        className={
                          upiQuery.data?.isConfigured ? 'text-[#16A34A]' : 'text-[#2563EB]'
                        }
                      >
                        {upiQuery.data?.isConfigured ? 'Connected' : 'Add UPI ID'}
                      </Text>
                    </View>
                  </Pressable>
                </View>
              </View>
            </ScrollView>

            <View
              style={{
                paddingBottom: Math.max(insets.bottom, 12),
                borderTopWidth: StyleSheet.hairlineWidth,
                borderTopColor: '#E2E8F0'
              }}
              className="bg-white px-3.5 pt-3"
            >
              <Pressable
                onPress={handleOpenProfile}
                style={({ pressed }) => (pressed ? { opacity: 0.78 } : undefined)}
                className="flex-row items-center justify-between rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] px-3 py-2.5"
                accessibilityRole="button"
                accessibilityLabel="Open profile and settings"
              >
                <View className="flex-1 flex-row items-center gap-2.5 pr-2">
                  <Avatar
                    fullName={profile?.fullName}
                    avatarUrl={profile?.avatarUrl}
                    size="sm"
                  />
                  <View className="flex-1">
                    <Text
                      numberOfLines={1}
                      style={{ fontSize: 13.5, fontWeight: '600' }}
                      className="text-[#0F172A]"
                    >
                      {profile?.fullName || 'Business Owner'}
                    </Text>
                    <Text numberOfLines={1} style={{ fontSize: 11 }} className="text-[#64748B]">
                      {activeTenant?.businessName ?? 'Account & Settings'}
                    </Text>
                  </View>
                </View>
                <Settings size={17} strokeWidth={1.9} color="#475569" />
              </Pressable>
            </View>
          </Animated.View>

          <Pressable
            onPress={closeSidebar}
            className="flex-1 bg-black/35"
            accessibilityRole="button"
            accessibilityLabel="Dismiss sidebar"
          />
        </View>
      </Modal>

      <WorkspaceSwitcherSheet
        visible={switcherOpen}
        onClose={() => setSwitcherOpen(false)}
      />

      <UpiSetupModal
        visible={upiModalOpen}
        initialUpiId={upiQuery.data?.upiId}
        initialPayeeName={upiQuery.data?.upiPayeeName}
        onClose={() => setUpiModalOpen(false)}
      />
    </>
  );
}
