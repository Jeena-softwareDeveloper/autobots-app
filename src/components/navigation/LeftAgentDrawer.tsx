import { useNavigation } from '@react-navigation/native';
import type { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import {
  BookOpen,
  Check,
  ChevronDown,
  ChevronsRight,
  ChevronUp,
  EllipsisVertical,
  Eraser,
  Folder,
  History,
  Home,
  Languages,
  LayoutGrid,
  Monitor,
  Moon,
  Sparkles,
  Sun,
  Users
} from 'lucide-react-native';
import React, { useEffect, useMemo, useState } from 'react';
import {
  BackHandler,
  Dimensions,
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View
} from 'react-native';
import Animated, {
  Easing,
  interpolate,
  useAnimatedStyle,
  useSharedValue,
  withTiming
} from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import Svg, { Circle, Path } from 'react-native-svg';
import {
  LANGUAGE_OPTIONS,
  resolveLanguageOption,
  type LanguageOption
} from '../../constants/languageOptions';
import { errorPulse, lightTap, successPulse } from '../../native/haptics';
import type { AppStackParamList } from '../../navigation/navigationTypes';
import { activitiesService } from '../../services/activitiesService';
import { inboxService } from '../../services/inboxService';
import { integrationsService } from '../../services/integrationsService';
import { profileService } from '../../services/profileService';
import { subscriptionService } from '../../services/subscriptionService';
import { tenantService } from '../../services/tenantService';
import { useAuthStore } from '../../store/authStore';
import { useSidebarStore } from '../../store/sidebarStore';
import { useTenantStore } from '../../store/tenantStore';
import { useDialog } from '../../hooks/useDialog';
import { useToastStore } from '../../store/toastStore';
import { useResponsiveScale } from '../../theme/responsive';
import type { ThemeMode } from '../../theme/themePalette';
import { CARD_ELEVATION, DESIGN_TOKENS } from '../../theme/tokens';
import { FONT_FAMILY } from '../../theme/typography';
import { useAppTheme } from '../../theme/useAppTheme';
import { formatShortDate } from '../../utils/date';
import { Avatar } from '../ui/Avatar';
import { ModalSheet } from '../ui/ModalSheet';

const SCREEN_WIDTH = Dimensions.get('window').width;

const THEME_OPTIONS: Array<{
  value: ThemeMode;
  label: string;
  sublabel: string;
}> = [
  { value: 'system', label: 'System', sublabel: 'Match your phone appearance' },
  { value: 'light', label: 'Light', sublabel: 'Bright clean background' },
  { value: 'dark', label: 'Dark', sublabel: 'Dark background for low light' }
];

export function LeftAgentDrawer(): React.JSX.Element {
  const insets = useSafeAreaInsets();
  const { colors, isDark, mode: themeMode, setMode: setThemeMode } = useAppTheme();
  const { rf } = useResponsiveScale();
  const navigation = useNavigation<NativeStackNavigationProp<AppStackParamList>>();

  const isOpen = useSidebarStore((s) => s.isOpen);
  const closeSidebar = useSidebarStore((s) => s.closeSidebar);
  const triggerHome = useSidebarStore((s) => s.triggerHome);
  const triggerClearChat = useSidebarStore((s) => s.triggerClearChat);

  const profile = useAuthStore((s) => s.profile);
  const updateProfile = useAuthStore((s) => s.updateProfile);
  const activeTenantId = useTenantStore((s) => s.activeTenantId);
  const activeTenant = useTenantStore((s) => s.activeTenant);
  const showToast = useToastStore((s) => s.showToast);
  const dialog = useDialog();
  const queryClient = useQueryClient();

  const [queriesWarm, setQueriesWarm] = useState(false);
  const [schedulesExpanded, setSchedulesExpanded] = useState(true);
  const [languageModalOpen, setLanguageModalOpen] = useState(false);
  const [themeModalOpen, setThemeModalOpen] = useState(false);
  const progress = useSharedValue(isOpen ? 1 : 0);

  useEffect(() => {
    const timer = setTimeout(() => {
      setQueriesWarm(true);
    }, 550);
    return () => clearTimeout(timer);
  }, []);

  useEffect(() => {
    progress.value = withTiming(isOpen ? 1 : 0, {
      duration: isOpen ? 235 : 190,
      easing: Easing.out(Easing.cubic)
    });
  }, [isOpen, progress]);

  useEffect(() => {
    if (!isOpen) {
      return;
    }
    const sub = BackHandler.addEventListener('hardwareBackPress', () => {
      closeSidebar();
      return true;
    });
    return () => sub.remove();
  }, [closeSidebar, isOpen]);

  const overlayAnimatedStyle = useAnimatedStyle(() => ({
    opacity: progress.value
  }));

  const drawerAnimatedStyle = useAnimatedStyle(() => ({
    transform: [
      {
        translateX: interpolate(progress.value, [0, 1], [-SCREEN_WIDTH, 0])
      }
    ]
  }));

  const queriesEnabled = Boolean(activeTenantId) && (isOpen || queriesWarm);

  const catalogQuery = useQuery({
    queryKey: ['integrations-catalog', activeTenantId],
    queryFn: () => integrationsService.listCatalog(),
    enabled: queriesEnabled,
    staleTime: 60000
  });

  const liveActivitiesQuery = useQuery({
    queryKey: ['activities-live', activeTenantId, 'all'],
    queryFn: () => activitiesService.getLiveActivities('all'),
    enabled: queriesEnabled,
    staleTime: 25000
  });

  const conversationsQuery = useQuery({
    queryKey: ['sidebar-conversations', activeTenantId],
    queryFn: () => inboxService.listConversations({ limit: 12 }),
    enabled: queriesEnabled,
    staleTime: 25000
  });

  const subscriptionQuery = useQuery({
    queryKey: ['subscription', activeTenantId],
    queryFn: () => subscriptionService.getCurrentSubscription(),
    enabled: queriesEnabled,
    staleTime: 30000
  });

  const botConfigQuery = useQuery({
    queryKey: ['bot-config', activeTenantId],
    queryFn: () => tenantService.getBotConfig(),
    enabled: queriesEnabled,
    staleTime: 30000
  });

  const activeLanguageOption = useMemo(
    () =>
      resolveLanguageOption(
        profile?.preferredLanguage,
        botConfigQuery.data?.aiSystemTone
      ),
    [profile?.preferredLanguage, botConfigQuery.data?.aiSystemTone]
  );

  const languageMutation = useMutation({
    mutationFn: async (option: LanguageOption) => {
      const updatedProfile = await profileService.updateMe({
        preferredLanguage: option.code
      });
      const updatedBot = activeTenantId
        ? await tenantService.updateBotConfig({
            aiSystemTone: option.aiSystemTone
          })
        : null;
      return { option, updatedProfile, updatedBot };
    },
    onSuccess: ({ option, updatedProfile, updatedBot }) => {
      successPulse();
      updateProfile(updatedProfile);
      if (updatedBot && activeTenantId) {
        queryClient.setQueryData(['bot-config', activeTenantId], updatedBot);
      }
      setLanguageModalOpen(false);
      showToast({
        type: 'success',
        message: `Language set to ${option.label}`
      });
    },
    onError: (error: Error) => {
      errorPulse();
      showToast({ type: 'error', message: error.message });
    }
  });

  const connectedAppsCount = useMemo(
    () => (catalogQuery.data ?? []).filter((app) => app.connected).length,
    [catalogQuery.data]
  );

  const dueInvoicesCount = liveActivitiesQuery.data?.pipeline.dueInvoicesCount ?? 0;
  const waitingChatsCount = liveActivitiesQuery.data?.pipeline.waitingChatsCount ?? 0;
  const hasAttentionBadge = dueInvoicesCount > 0 || waitingChatsCount > 0;

  const planStatus = subscriptionQuery.data?.planStatus ?? activeTenant?.planStatus ?? 'TRIAL';
  const planExpiresAt = subscriptionQuery.data?.planExpiresAt ?? null;
  const isPlanExpired =
    planExpiresAt !== null &&
    !Number.isNaN(new Date(planExpiresAt).getTime()) &&
    new Date(planExpiresAt).getTime() <= Date.now();
  const isPaidUser = planStatus === 'ACTIVE' && !isPlanExpired;

  const displayName =
    profile?.fullName?.trim() || activeTenant?.businessName?.trim() || 'Testing Owner';

  const scheduleMovements = useMemo(
    () => (liveActivitiesQuery.data?.movements ?? []).slice(0, 6),
    [liveActivitiesQuery.data?.movements]
  );

  const recentConversations = useMemo(
    () => (conversationsQuery.data?.items ?? []).slice(0, 6),
    [conversationsQuery.data?.items]
  );

  const navigateAndClose = (action: () => void): void => {
    lightTap();
    closeSidebar();
    action();
  };

  return (
    <Animated.View
      pointerEvents={isOpen ? 'auto' : 'none'}
      style={[styles.overlayWrap, overlayAnimatedStyle]}
    >
      <View
        style={[
          styles.backdrop,
          { backgroundColor: isDark ? 'rgba(0,0,0,0.68)' : 'rgba(15,23,42,0.22)' }
        ]}
      />

      <Animated.View
        style={[
          styles.drawerContainer,
          drawerAnimatedStyle,
          {
            backgroundColor: colors.canvas,
            paddingTop: Math.max(insets.top, 10) + 6
          }
        ]}
      >
        <View style={styles.flexOne}>
          <View style={styles.topHeader}>
            <View style={styles.brandHeaderLeft}>
              <View
                style={[
                  styles.brandMarkCircle,
                  {
                    backgroundColor: isDark ? '#1E3A8A' : '#EFF6FF',
                    borderColor: isDark ? '#2563EB' : '#BFDBFE'
                  }
                ]}
              >
                <Svg width={17} height={17} viewBox="0 0 32 32" fill="none">
                  <Path
                    d="M10 6 H23 M18 6 V19.5 C18 24.2 14.4 27 9.8 27 C6.6 27 4.5 25 4.5 22"
                    stroke={isDark ? '#FFFFFF' : DESIGN_TOKENS.primary}
                    strokeWidth={3.4}
                    strokeLinecap="round"
                    strokeLinejoin="round"
                  />
                  <Circle
                    cx={24.5}
                    cy={23.5}
                    r={2.2}
                    fill={isDark ? '#60A5FA' : DESIGN_TOKENS.primary}
                  />
                </Svg>
              </View>
              <Text
                numberOfLines={1}
                style={[
                  styles.userNameText,
                  { fontSize: rf(17), color: colors.textPrimary }
                ]}
              >
                Testing AI
              </Text>
            </View>

            <TouchableOpacity
              activeOpacity={0.78}
              onPress={() => {
                lightTap();
                closeSidebar();
              }}
              style={[
                styles.circleBtn,
                {
                  backgroundColor: colors.surface,
                  borderColor: colors.border
                }
              ]}
              accessibilityRole="button"
              accessibilityLabel="Close navigation drawer"
            >
              <ChevronsRight size={19} strokeWidth={2} color={colors.textPrimary} />
            </TouchableOpacity>
          </View>

          <ScrollView
            style={styles.flexOne}
            contentContainerStyle={styles.scrollContent}
            keyboardShouldPersistTaps="handled"
            showsVerticalScrollIndicator={false}
          >
            <View
              style={[
                styles.menuGroupCard,
                CARD_ELEVATION,
                {
                  backgroundColor: colors.surface,
                  borderColor: colors.border
                }
              ]}
            >
              <TouchableOpacity
                activeOpacity={0.76}
                onPress={() =>
                  navigateAndClose(() => {
                    triggerHome();
                    navigation.navigate('MainTabs', { screen: 'HomeTab' });
                  })
                }
                style={[styles.menuItemRow, { borderBottomColor: colors.border }]}
                accessibilityRole="button"
              >
                <Home size={19} strokeWidth={1.9} color={colors.textPrimary} />
                <Text
                  style={[
                    styles.menuItemText,
                    { fontSize: rf(14.5), color: colors.textPrimary }
                  ]}
                >
                  Home
                </Text>
              </TouchableOpacity>

              <TouchableOpacity
                activeOpacity={0.76}
                onPress={() => {
                  lightTap();
                  dialog.show({
                    title: "Clear today's chat?",
                    message:
                      "This removes today's messages from your screen. Schedules, automations, and pending approvals stay exactly as they are.",
                    variant: 'danger',
                    confirmLabel: 'Clear chat',
                    cancelLabel: 'Keep chat',
                    confirmVariant: 'danger',
                    onConfirm: () => {
                      closeSidebar();
                      triggerClearChat();
                      navigation.navigate('MainTabs', { screen: 'HomeTab' });
                    }
                  });
                }}
                style={[styles.menuItemRow, { borderBottomColor: colors.border }]}
                accessibilityRole="button"
                accessibilityLabel="Clear today's chat"
              >
                <Eraser size={19} strokeWidth={1.9} color={colors.textPrimary} />
                <Text
                  style={[
                    styles.menuItemText,
                    { fontSize: rf(14.5), color: colors.textPrimary }
                  ]}
                >
                  Clear Chat
                </Text>
              </TouchableOpacity>

              <TouchableOpacity
                activeOpacity={0.76}
                onPress={() =>
                  navigateAndClose(() =>
                    navigation.navigate('MainTabs', { screen: 'ActivitiesTab' })
                  )
                }
                style={[styles.menuItemRow, { borderBottomColor: colors.border }]}
                accessibilityRole="button"
              >
                <History size={19} strokeWidth={1.9} color={colors.textPrimary} />
                <Text
                  style={[
                    styles.menuItemText,
                    { fontSize: rf(14.5), color: colors.textPrimary }
                  ]}
                >
                  Live Bots
                </Text>
              </TouchableOpacity>

              <TouchableOpacity
                activeOpacity={0.76}
                onPress={() => navigateAndClose(() => navigation.navigate('Apps'))}
                style={[styles.menuItemRow, { borderBottomColor: colors.border }]}
                accessibilityRole="button"
              >
                <LayoutGrid size={19} strokeWidth={1.9} color={colors.textPrimary} />
                <Text
                  style={[
                    styles.menuItemText,
                    { fontSize: rf(14.5), color: colors.textPrimary }
                  ]}
                >
                  Apps
                </Text>
                <View
                  style={[
                    styles.countPill,
                    {
                      backgroundColor: isDark ? '#172554' : '#EFF6FF'
                    }
                  ]}
                >
                  <Text
                    style={[
                      styles.countPillText,
                      {
                        fontSize: rf(11),
                        color: isDark ? '#60A5FA' : DESIGN_TOKENS.primary
                      }
                    ]}
                  >
                    {connectedAppsCount} Active
                  </Text>
                </View>
              </TouchableOpacity>

              <TouchableOpacity
                activeOpacity={0.76}
                onPress={() =>
                  navigateAndClose(() => navigation.navigate('BusinessInbox'))
                }
                style={[styles.menuItemRow, { borderBottomColor: colors.border }]}
                accessibilityRole="button"
              >
                <Folder size={19} strokeWidth={1.9} color={colors.textPrimary} />
                <Text
                  style={[
                    styles.menuItemText,
                    { fontSize: rf(14.5), color: colors.textPrimary }
                  ]}
                >
                  Business
                </Text>
                {hasAttentionBadge ? <View style={styles.attentionDot} /> : null}
              </TouchableOpacity>

              <TouchableOpacity
                activeOpacity={0.76}
                onPress={() =>
                  navigateAndClose(() =>
                    navigation.navigate('MainTabs', {
                      screen: 'CustomersTab',
                      params: { segment: 'leads' }
                    })
                  )
                }
                style={[styles.menuItemRow, { borderBottomColor: colors.border }]}
                accessibilityRole="button"
              >
                <Users size={19} strokeWidth={1.9} color={colors.textPrimary} />
                <Text
                  style={[
                    styles.menuItemText,
                    { fontSize: rf(14.5), color: colors.textPrimary }
                  ]}
                >
                  Leads
                </Text>
              </TouchableOpacity>

              <TouchableOpacity
                activeOpacity={0.76}
                onPress={() => navigateAndClose(() => navigation.navigate('TenantSkills'))}
                style={[styles.menuItemRow, { borderBottomColor: colors.border }]}
                accessibilityRole="button"
                accessibilityLabel="Open skills"
              >
                <Sparkles size={19} strokeWidth={1.9} color={colors.textPrimary} />
                <Text
                  style={[
                    styles.menuItemText,
                    { fontSize: rf(14.5), color: colors.textPrimary }
                  ]}
                >
                  Skills
                </Text>
              </TouchableOpacity>

              <TouchableOpacity
                activeOpacity={0.76}
                onPress={() => navigateAndClose(() => navigation.navigate('KnowledgeBase'))}
                style={styles.menuItemLastRow}
                accessibilityRole="button"
                accessibilityLabel="Open documents"
              >
                <BookOpen size={19} strokeWidth={1.9} color={colors.textPrimary} />
                <Text
                  style={[
                    styles.menuItemText,
                    { fontSize: rf(14.5), color: colors.textPrimary }
                  ]}
                >
                  Documents
                </Text>
              </TouchableOpacity>
            </View>

            <TouchableOpacity
              activeOpacity={0.86}
              onPress={() =>
                navigateAndClose(() => navigation.navigate('SubscriptionPlans'))
              }
              style={styles.proBanner}
              accessibilityRole="button"
            >
              <View style={styles.proBannerLeft}>
                <Svg width={22} height={22} viewBox="0 0 32 32" fill="none">
                  <Path
                    d="M10 6 H23 M18 6 V19.5 C18 24.2 14.4 27 9.8 27 C6.6 27 4.5 25 4.5 22"
                    stroke="#FFFFFF"
                    strokeWidth={3.2}
                    strokeLinecap="round"
                    strokeLinejoin="round"
                  />
                  <Circle cx={24.5} cy={23.5} r={2.2} fill="#93C5FD" />
                </Svg>
                <View style={styles.flexOne}>
                  <Text style={[styles.proTitle, { fontSize: rf(14.5) }]}>
                    Testing Pro
                  </Text>
                  <Text
                    numberOfLines={1}
                    style={[styles.proSub, { fontSize: rf(11.8) }]}
                  >
                    {isPaidUser
                      ? 'Active plan · Unlimited AI & Voice'
                      : 'Early access to new features'}
                  </Text>
                </View>
              </View>

              <View style={styles.upgradeBtn}>
                <Text style={[styles.upgradeBtnText, { fontSize: rf(12.5) }]}>
                  {isPaidUser ? 'Manage' : 'Upgrade'}
                </Text>
              </View>
            </TouchableOpacity>

            <TouchableOpacity
              activeOpacity={0.74}
              onPress={() => {
                lightTap();
                setSchedulesExpanded((prev) => !prev);
              }}
              style={styles.sectionHeaderRow}
              accessibilityRole="button"
            >
              <Text
                style={[
                  styles.sectionHeaderText,
                  { fontSize: rf(12.5), color: colors.textMuted }
                ]}
              >
                Schedules
              </Text>
              {schedulesExpanded ? (
                <ChevronUp size={16} strokeWidth={2} color={colors.textMuted} />
              ) : (
                <ChevronDown size={16} strokeWidth={2} color={colors.textMuted} />
              )}
            </TouchableOpacity>

            {schedulesExpanded ? (
              <View style={styles.conversationsList}>
                {scheduleMovements.length > 0 ? (
                  scheduleMovements.map((item) => (
                    <TouchableOpacity
                      key={item.id}
                      activeOpacity={0.74}
                      onPress={() =>
                        navigateAndClose(() => {
                          if (item.target.kind === 'chat') {
                            navigation.navigate('ChatDetail', {
                              conversationId: item.target.conversationId,
                              contactName: item.target.contactName,
                              contactPhone: item.target.contactPhone,
                              leadStatus: item.target.leadStatus
                            });
                          } else if (item.target.kind === 'lead') {
                            navigation.navigate('LeadDetail', {
                              leadId: item.target.leadId
                            });
                          } else {
                            navigation.navigate('InvoiceDetail', {
                              invoiceId: item.target.invoiceId
                            });
                          }
                        })
                      }
                      style={styles.conversationRow}
                      accessibilityRole="button"
                    >
                      <View style={styles.flexOne}>
                        <Text
                          numberOfLines={1}
                          style={[
                            styles.conversationTitle,
                            { fontSize: rf(14.5), color: colors.textPrimary }
                          ]}
                        >
                          {item.title}
                        </Text>
                        <Text
                          numberOfLines={1}
                          style={[
                            styles.conversationMeta,
                            { fontSize: rf(12), color: colors.textMuted }
                          ]}
                        >
                          {item.description}
                        </Text>
                      </View>
                      <EllipsisVertical
                        size={16}
                        strokeWidth={1.8}
                        color={colors.textMuted}
                      />
                    </TouchableOpacity>
                  ))
                ) : recentConversations.length > 0 ? (
                  recentConversations.map((conv) => (
                    <TouchableOpacity
                      key={conv.id}
                      activeOpacity={0.74}
                      onPress={() =>
                        navigateAndClose(() =>
                          navigation.navigate('ChatDetail', {
                            conversationId: conv.id,
                            contactName: conv.lead.contactName,
                            contactPhone: conv.lead.contactPhone,
                            leadStatus: conv.lead.status
                          })
                        )
                      }
                      style={styles.conversationRow}
                      accessibilityRole="button"
                    >
                      <View style={styles.flexOne}>
                        <Text
                          numberOfLines={1}
                          style={[
                            styles.conversationTitle,
                            { fontSize: rf(14.5), color: colors.textPrimary }
                          ]}
                        >
                          {conv.lead.contactName}
                        </Text>
                        <Text
                          numberOfLines={1}
                          style={[
                            styles.conversationMeta,
                            { fontSize: rf(12), color: colors.textMuted }
                          ]}
                        >
                          {conv.lastMessagePreview?.trim() ||
                            formatShortDate(conv.lastMessageAt ?? conv.updatedAt)}
                        </Text>
                      </View>
                      <EllipsisVertical
                        size={16}
                        strokeWidth={1.8}
                        color={colors.textMuted}
                      />
                    </TouchableOpacity>
                  ))
                ) : (
                  <Text
                    style={[
                      styles.emptyConvText,
                      { fontSize: rf(13), color: colors.textMuted }
                    ]}
                  >
                    Upcoming follow-up schedules will appear here.
                  </Text>
                )}
              </View>
            ) : null}
          </ScrollView>

          <View
            style={[
              styles.bottomBar,
              {
                paddingBottom: Math.max(insets.bottom, 10) + 6,
                backgroundColor: colors.canvas,
                borderTopColor: colors.border
              }
            ]}
          >
            <TouchableOpacity
              activeOpacity={0.8}
              onPress={() =>
                navigateAndClose(() => navigation.navigate('ProfileSettings'))
              }
              style={[
                styles.profileRow,
                {
                  backgroundColor: isDark ? '#2C2C32' : '#FFFFFF',
                  borderColor: isDark ? '#45454E' : '#E6EDF5'
                }
              ]}
              accessibilityRole="button"
              accessibilityLabel="Open account profile"
            >
              <Avatar
                fullName={displayName}
                avatarUrl={profile?.avatarUrl}
                size="sm"
              />
              <Text
                numberOfLines={1}
                style={[
                  styles.userNameText,
                  { fontSize: rf(16), color: colors.textPrimary }
                ]}
              >
                {displayName}
              </Text>
            </TouchableOpacity>

            <View style={styles.bottomActionsRow}>
              <TouchableOpacity
                activeOpacity={0.78}
                onPress={() => {
                  lightTap();
                  setThemeModalOpen(true);
                }}
                style={[
                  styles.languageChipBtn,
                  {
                    backgroundColor: isDark ? '#2C2C32' : '#FFFFFF',
                    borderColor: isDark ? '#45454E' : '#E6EDF5'
                  }
                ]}
                accessibilityRole="button"
                accessibilityLabel="Configure theme"
              >
                {themeMode === 'dark' ? (
                  <Moon
                    size={17}
                    strokeWidth={2}
                    color={isDark ? '#FBBF24' : '#4F46E5'}
                  />
                ) : themeMode === 'light' ? (
                  <Sun size={17} strokeWidth={2} color="#D97706" />
                ) : (
                  <Monitor
                    size={17}
                    strokeWidth={2}
                    color={isDark ? '#60A5FA' : DESIGN_TOKENS.primary}
                  />
                )}
                <Text
                  numberOfLines={1}
                  style={[
                    styles.languageChipText,
                    { fontSize: rf(13.5), color: colors.textPrimary }
                  ]}
                >
                  {themeMode === 'dark'
                    ? 'Dark'
                    : themeMode === 'light'
                      ? 'Light'
                      : 'System'}
                </Text>
              </TouchableOpacity>

              <TouchableOpacity
                activeOpacity={0.78}
                onPress={() => {
                  lightTap();
                  setLanguageModalOpen(true);
                }}
                style={[
                  styles.languageChipBtn,
                  {
                    backgroundColor: isDark ? '#2C2C32' : '#FFFFFF',
                    borderColor: isDark ? '#45454E' : '#E6EDF5'
                  }
                ]}
                accessibilityRole="button"
                accessibilityLabel="Configure language"
              >
                <Languages
                  size={17}
                  strokeWidth={2}
                  color={isDark ? '#60A5FA' : DESIGN_TOKENS.primary}
                />
                <Text
                  numberOfLines={1}
                  style={[
                    styles.languageChipText,
                    { fontSize: rf(13.5), color: colors.textPrimary }
                  ]}
                >
                  {activeLanguageOption.shortLabel}
                </Text>
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </Animated.View>

      <ModalSheet
        visible={themeModalOpen}
        onClose={() => setThemeModalOpen(false)}
        title="Appearance Theme"
      >
        <View style={styles.langSheetList}>
          {THEME_OPTIONS.map((option) => {
            const selected = themeMode === option.value;
            const iconColor = selected
              ? DESIGN_TOKENS.primary
              : colors.textSecondary;
            return (
              <TouchableOpacity
                key={option.value}
                activeOpacity={0.8}
                onPress={() => {
                  lightTap();
                  setThemeMode(option.value);
                  setThemeModalOpen(false);
                  void profileService
                    .updateMe({ preferredTheme: option.value })
                    .then((updated) => updateProfile(updated))
                    .catch(() => undefined);
                }}
                style={[
                  styles.langOptionRow,
                  {
                    backgroundColor: selected
                      ? isDark
                        ? '#172554'
                        : '#EFF6FF'
                      : colors.surface,
                    borderColor: selected ? DESIGN_TOKENS.primary : colors.border
                  }
                ]}
                accessibilityRole="button"
                accessibilityState={{ selected }}
              >
                {option.value === 'dark' ? (
                  <Moon size={18} strokeWidth={2} color={iconColor} />
                ) : option.value === 'light' ? (
                  <Sun size={18} strokeWidth={2} color={iconColor} />
                ) : (
                  <Monitor size={18} strokeWidth={2} color={iconColor} />
                )}
                <View style={styles.flexOne}>
                  <Text
                    style={[
                      styles.langOptionTitle,
                      { fontSize: rf(14.5), color: colors.textPrimary }
                    ]}
                  >
                    {option.label}
                  </Text>
                  <Text
                    style={[
                      styles.langOptionSub,
                      { fontSize: rf(12), color: colors.textMuted }
                    ]}
                  >
                    {option.sublabel}
                  </Text>
                </View>
                {selected ? (
                  <Check size={17} strokeWidth={2.3} color={DESIGN_TOKENS.primary} />
                ) : null}
              </TouchableOpacity>
            );
          })}
        </View>
      </ModalSheet>

      <ModalSheet
        visible={languageModalOpen}
        onClose={() => setLanguageModalOpen(false)}
        title="AI & Reply Language"
      >
        <View style={styles.langSheetList}>
          {LANGUAGE_OPTIONS.map((option) => {
            const selected = activeLanguageOption.code === option.code;
            return (
              <TouchableOpacity
                key={option.code}
                activeOpacity={0.8}
                disabled={languageMutation.isPending}
                onPress={() => {
                  lightTap();
                  languageMutation.mutate(option);
                }}
                style={[
                  styles.langOptionRow,
                  {
                    backgroundColor: selected
                      ? isDark
                        ? '#172554'
                        : '#EFF6FF'
                      : colors.surface,
                    borderColor: selected ? DESIGN_TOKENS.primary : colors.border
                  }
                ]}
                accessibilityRole="button"
                accessibilityState={{ selected }}
              >
                <View style={styles.flexOne}>
                  <Text
                    style={[
                      styles.langOptionTitle,
                      { fontSize: rf(14.5), color: colors.textPrimary }
                    ]}
                  >
                    {option.label}
                  </Text>
                  <Text
                    style={[
                      styles.langOptionSub,
                      { fontSize: rf(12), color: colors.textMuted }
                    ]}
                  >
                    {option.sublabel}
                  </Text>
                </View>
                {selected ? (
                  <Check size={17} strokeWidth={2.3} color={DESIGN_TOKENS.primary} />
                ) : null}
              </TouchableOpacity>
            );
          })}
        </View>
      </ModalSheet>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  flexOne: {
    flex: 1
  },
  overlayWrap: {
    position: 'absolute',
    top: 0,
    right: 0,
    bottom: 0,
    left: 0,
    zIndex: 40
  },
  backdrop: {
    position: 'absolute',
    top: 0,
    right: 0,
    bottom: 0,
    left: 0
  },
  drawerContainer: {
    width: '100%',
    height: '100%'
  },
  topHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 16,
    paddingBottom: 14,
    gap: 12
  },
  profileRow: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    minHeight: 44,
    borderRadius: 22,
    borderWidth: 1,
    paddingLeft: 6,
    paddingRight: 12
  },
  userNameText: {
    flex: 1,
    fontFamily: FONT_FAMILY.semibold
  },
  circleBtn: {
    width: 40,
    height: 40,
    borderRadius: 20,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center'
  },
  scrollContent: {
    paddingHorizontal: 16,
    paddingBottom: 20
  },
  menuGroupCard: {
    borderRadius: 16,
    borderWidth: 1,
    overflow: 'hidden'
  },
  menuItemRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 14,
    paddingHorizontal: 16,
    minHeight: 52,
    borderBottomWidth: StyleSheet.hairlineWidth
  },
  menuItemLastRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 14,
    paddingHorizontal: 16,
    minHeight: 52
  },
  menuItemText: {
    flex: 1,
    fontFamily: FONT_FAMILY.medium
  },
  countPill: {
    borderRadius: 999,
    paddingHorizontal: 8,
    paddingVertical: 3
  },
  countPillText: {
    fontFamily: FONT_FAMILY.semibold
  },
  attentionDot: {
    width: 8,
    height: 8,
    borderRadius: 4,
    backgroundColor: '#F59E0B'
  },
  proBanner: {
    marginTop: 14,
    borderRadius: 16,
    backgroundColor: '#2563EB',
    paddingHorizontal: 14,
    paddingVertical: 13,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 10
  },
  proBannerLeft: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 11
  },
  proTitle: {
    color: '#FFFFFF',
    fontFamily: FONT_FAMILY.bold
  },
  proSub: {
    marginTop: 1,
    color: '#DBEAFE',
    fontFamily: FONT_FAMILY.regular
  },
  upgradeBtn: {
    backgroundColor: '#1D4ED8',
    borderRadius: 999,
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.28)',
    paddingHorizontal: 14,
    paddingVertical: 7
  },
  upgradeBtnText: {
    color: '#FFFFFF',
    fontFamily: FONT_FAMILY.semibold
  },
  sectionHeaderRow: {
    marginTop: 20,
    marginBottom: 8,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 2
  },
  sectionHeaderText: {
    fontFamily: FONT_FAMILY.medium
  },
  conversationsList: {
    gap: 4
  },
  conversationRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: 10,
    paddingHorizontal: 2,
    gap: 10
  },
  conversationTitle: {
    fontFamily: FONT_FAMILY.medium
  },
  conversationMeta: {
    marginTop: 2,
    fontFamily: FONT_FAMILY.regular
  },
  emptyConvText: {
    paddingVertical: 14,
    fontFamily: FONT_FAMILY.regular
  },
  brandHeaderLeft: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10
  },
  brandMarkCircle: {
    width: 34,
    height: 34,
    borderRadius: 17,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center'
  },
  bottomBar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 10,
    paddingHorizontal: 16,
    paddingTop: 12,
    borderTopWidth: StyleSheet.hairlineWidth
  },
  bottomActionsRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8
  },
  languageChipBtn: {
    height: 44,
    borderRadius: 22,
    borderWidth: 1,
    paddingHorizontal: 14,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6
  },
  languageChipText: {
    fontFamily: FONT_FAMILY.semibold
  },
  langSheetList: {
    gap: 8,
    paddingBottom: 8
  },
  langOptionRow: {
    borderRadius: 14,
    borderWidth: 1,
    paddingHorizontal: 14,
    paddingVertical: 12,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12
  },
  langOptionTitle: {
    fontFamily: FONT_FAMILY.semibold
  },
  langOptionSub: {
    marginTop: 2,
    fontFamily: FONT_FAMILY.regular
  }
});
