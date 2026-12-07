import type { BottomTabScreenProps } from '@react-navigation/bottom-tabs';
import { type CompositeScreenProps, useNavigation } from '@react-navigation/native';
import type {
  NativeStackNavigationProp,
  NativeStackScreenProps
} from '@react-navigation/native-stack';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import {
  ArrowLeft,
  ArrowLeftRight,
  BookOpen,
  Bot,
  CreditCard,
  Edit3,
  IndianRupee,
  Languages,
  Link2,
  LogOut,
  Monitor,
  Moon,
  Sparkles,
  Sun
} from 'lucide-react-native';
import React, { useMemo, useState } from 'react';
import { StyleSheet, Switch, Text, TouchableOpacity, View } from 'react-native';
import { EmailVerifyBanner } from '../../components/auth/EmailVerifyBanner';
import { ScreenWrapper } from '../../components/layout/ScreenWrapper';
import {
  SETTINGS_BLUE,
  SettingsDivider,
  SettingsGroupCard,
  SettingsNavRow,
  SettingsSectionLabel
} from '../../components/settings/SettingsPrimitives';
import { UpiSetupModal } from '../../components/settings/UpiSetupModal';
import { WorkspaceSwitcherSheet } from '../../components/settings/WorkspaceSwitcherSheet';
import { Button } from '../../components/ui/Button';
import { Input } from '../../components/ui/Input';
import { ModalSheet } from '../../components/ui/ModalSheet';
import { errorPulse, lightTap, successPulse } from '../../native/haptics';
import type {
  AppStackParamList,
  MainTabParamList
} from '../../navigation/navigationTypes';
import { integrationsService } from '../../services/integrationsService';
import { profileService } from '../../services/profileService';
import { tenantService } from '../../services/tenantService';
import { useAuthStore } from '../../store/authStore';
import { useTenantStore } from '../../store/tenantStore';
import { useToastStore } from '../../store/toastStore';
import { useUiPreferencesStore } from '../../store/uiPreferencesStore';
import { useResponsiveScale } from '../../theme/responsive';
import type { ThemeMode } from '../../theme/themePalette';
import { CARD_ELEVATION, DESIGN_TOKENS } from '../../theme/tokens';
import { FONT_FAMILY } from '../../theme/typography';
import { useAppTheme } from '../../theme/useAppTheme';
import type { PreferredLanguage } from '../../types/auth.types';

type StackProfileProps = NativeStackScreenProps<
  AppStackParamList,
  'ProfileSettings'
>;
type TabProfileProps = CompositeScreenProps<
  BottomTabScreenProps<MainTabParamList, 'ProfileTab'>,
  NativeStackScreenProps<AppStackParamList>
>;
type Props = StackProfileProps | TabProfileProps;

const THEME_OPTIONS: Array<{ value: ThemeMode; label: string }> = [
  { value: 'system', label: 'System' },
  { value: 'light', label: 'Light' },
  { value: 'dark', label: 'Dark' }
];

type ReplyLanguagePreset = 'tanglish' | 'ta' | 'en';

const REPLY_LANGUAGE_PRESETS: Array<{
  key: ReplyLanguagePreset;
  label: string;
  preferredLanguage: PreferredLanguage;
  aiSystemTone: string;
}> = [
  {
    key: 'tanglish',
    label: 'Tamil + English',
    preferredLanguage: 'ta',
    aiSystemTone: 'professional_tamil_english'
  },
  {
    key: 'ta',
    label: 'Tamil',
    preferredLanguage: 'ta',
    aiSystemTone: 'friendly_local'
  },
  {
    key: 'en',
    label: 'English',
    preferredLanguage: 'en',
    aiSystemTone: 'formal_english'
  }
];

function getInitials(name?: string | null): string {
  const parts = (name ?? '').trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) {
    return 'JE';
  }
  if (parts.length === 1) {
    return (parts[0] ?? 'JE').slice(0, 2).toUpperCase();
  }
  return `${parts[0]?.[0] ?? ''}${parts[1]?.[0] ?? ''}`.toUpperCase();
}

export function ProfileSettingsScreen({ route }: Props): React.JSX.Element {
  const isTabMode = route.name === 'ProfileTab';
  const appNav = useNavigation<NativeStackNavigationProp<AppStackParamList>>();
  const queryClient = useQueryClient();
  const profile = useAuthStore((s) => s.profile);
  const updateProfile = useAuthStore((s) => s.updateProfile);
  const signOut = useAuthStore((s) => s.signOut);
  const activeTenantId = useTenantStore((s) => s.activeTenantId);
  const activeTenant = useTenantStore((s) => s.activeTenant);
  const setTenants = useTenantStore((s) => s.setTenants);
  const showToast = useToastStore((s) => s.showToast);
  const simpleMode = useUiPreferencesStore((s) => s.simpleMode);
  const setSimpleMode = useUiPreferencesStore((s) => s.setSimpleMode);
  const { colors, isDark, mode: themeMode, setMode: setThemeMode } = useAppTheme();
  const { rf } = useResponsiveScale();

  const [switcherOpen, setSwitcherOpen] = useState(false);
  const [upiModalOpen, setUpiModalOpen] = useState(false);
  const [editBusinessOpen, setEditBusinessOpen] = useState(false);
  const [editBusinessName, setEditBusinessName] = useState(
    activeTenant?.businessName ?? ''
  );
  const [editCategory, setEditCategory] = useState(
    activeTenant?.businessCategory ?? ''
  );
  const [editCity, setEditCity] = useState(activeTenant?.city ?? '');
  const [editGstin, setEditGstin] = useState(activeTenant?.gstin ?? '');

  const catalogQuery = useQuery({
    queryKey: ['integrations-catalog', activeTenantId],
    queryFn: () => integrationsService.listCatalog(),
    enabled: Boolean(activeTenantId),
    staleTime: 15000
  });

  const upiQuery = useQuery({
    queryKey: ['upi-config', activeTenantId],
    queryFn: () => tenantService.getUpiConfig(),
    enabled: Boolean(activeTenantId),
    staleTime: 15000
  });

  const botConfigQuery = useQuery({
    queryKey: ['bot-config', activeTenantId],
    queryFn: () => tenantService.getBotConfig(),
    enabled: Boolean(activeTenantId),
    staleTime: 15000
  });

  const connectedAppsCount = useMemo(() => {
    const apps = catalogQuery.data ?? [];
    return apps.filter((item) => item.connected).length;
  }, [catalogQuery.data]);
  const totalAppsCount = (catalogQuery.data ?? []).length;

  const activeLanguagePreset: ReplyLanguagePreset = useMemo(() => {
    const tone = botConfigQuery.data?.aiSystemTone;
    if (tone === 'formal_english' || (profile?.preferredLanguage === 'en' && !tone)) {
      return 'en';
    }
    if (tone === 'friendly_local') {
      return 'ta';
    }
    return 'tanglish';
  }, [botConfigQuery.data?.aiSystemTone, profile?.preferredLanguage]);

  const replyLanguageMutation = useMutation({
    mutationFn: async (preset: (typeof REPLY_LANGUAGE_PRESETS)[number]) => {
      const [updatedProfile, updatedBot] = await Promise.all([
        profileService.updateMe({ preferredLanguage: preset.preferredLanguage }),
        tenantService.updateBotConfig({ aiSystemTone: preset.aiSystemTone })
      ]);
      return { updatedProfile, updatedBot };
    },
    onSuccess: ({ updatedProfile, updatedBot }) => {
      successPulse();
      updateProfile(updatedProfile);
      queryClient.setQueryData(['bot-config', activeTenantId], updatedBot);
      showToast({ type: 'success', message: 'AI reply language updated' });
    },
    onError: (error: Error) => {
      errorPulse();
      showToast({ type: 'error', message: error.message });
    }
  });

  const saveBusinessMutation = useMutation({
    mutationFn: async () => {
      const trimmedName = editBusinessName.trim();
      const trimmedCategory = editCategory.trim();
      if (!trimmedName || !trimmedCategory) {
        throw new Error('Business name and category are required');
      }
      await tenantService.completeOnboarding({
        businessName: trimmedName,
        industry: trimmedCategory,
        city: editCity.trim() || undefined,
        gstin: editGstin.trim() || undefined,
        preferredLanguage: profile?.preferredLanguage ?? 'ta',
        currencyCode: activeTenant?.currencyCode ?? 'INR'
      });
      return tenantService.getMyTenants();
    },
    onSuccess: (tenants) => {
      successPulse();
      setTenants(tenants);
      setEditBusinessOpen(false);
      showToast({ type: 'success', message: 'Business profile updated' });
    },
    onError: (error: Error) => {
      errorPulse();
      showToast({ type: 'error', message: error.message });
    }
  });

  const openEditModal = (): void => {
    lightTap();
    setEditBusinessName(activeTenant?.businessName ?? '');
    setEditCategory(activeTenant?.businessCategory ?? '');
    setEditCity(activeTenant?.city ?? '');
    setEditGstin(activeTenant?.gstin ?? '');
    setEditBusinessOpen(true);
  };

  const planBadgeLabel =
    activeTenant?.planStatus === 'ACTIVE'
      ? 'Pro Active'
      : activeTenant?.planStatus === 'SUSPENDED'
        ? 'Plan Expired'
        : 'Trial Plan';

  const locationSummary =
    [activeTenant?.city, activeTenant?.state].filter(Boolean).join(', ') || 'India';
  const upiSubtitle = upiQuery.data?.upiId
    ? `UPI: ${upiQuery.data.upiId}${activeTenant?.gstin ? ` · GSTIN ${activeTenant.gstin}` : ''}`
    : activeTenant?.gstin
      ? `GSTIN ${activeTenant.gstin} · Tap to add Direct UPI ID`
      : 'Configure Direct UPI ID & GSTIN for bills';

  return (
    <ScreenWrapper
      edges={['top', 'bottom']}
      scrollable
      header={
        isTabMode ? (
          <View
            style={[
              styles.tabHeaderBar,
              {
                backgroundColor: colors.surface,
                borderBottomColor: colors.border
              }
            ]}
          >
            <Text
              style={[
                styles.tabHeaderTitle,
                { fontSize: rf(20), color: colors.textPrimary }
              ]}
            >
              Profile
            </Text>
          </View>
        ) : (
          <View
            style={[
              styles.headerBar,
              {
                backgroundColor: colors.surface,
                borderBottomColor: colors.border
              }
            ]}
          >
            <TouchableOpacity
              activeOpacity={0.72}
              delayPressIn={0}
              hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}
              onPress={() => {
                lightTap();
                appNav.goBack();
              }}
              style={styles.headerActionBtn}
              accessibilityRole="button"
              accessibilityLabel="Go back"
            >
              <ArrowLeft size={21} strokeWidth={2} color={colors.textPrimary} />
            </TouchableOpacity>

            <Text
              numberOfLines={1}
              style={[
                styles.headerTitle,
                { fontSize: rf(18), color: colors.textPrimary }
              ]}
            >
              Profile &amp; Settings
            </Text>
          </View>
        )
      }
      contentContainerStyle={styles.scrollContent}
    >
      <EmailVerifyBanner />

      <View
        style={[
          styles.businessHeroCard,
          !isDark && CARD_ELEVATION,
          {
            backgroundColor: colors.surface,
            borderColor: colors.border
          }
        ]}
      >
        <View style={styles.heroTopRow}>
          <View style={styles.shopAvatarCircle}>
            <Text style={[styles.shopAvatarText, { fontSize: rf(17) }]}>
              {getInitials(activeTenant?.businessName)}
            </Text>
          </View>

          <View style={styles.heroInfoCol}>
            <Text
              numberOfLines={1}
              style={[
                styles.heroShopName,
                { fontSize: rf(17), color: colors.textPrimary }
              ]}
            >
              {activeTenant?.businessName ?? 'Select Workspace'}
            </Text>
            <Text
              numberOfLines={1}
              style={[styles.heroMeta, { fontSize: rf(12.5), color: colors.textSecondary }]}
            >
              {activeTenant?.businessCategory ?? 'Local Business'} • {locationSummary}
            </Text>
          </View>

          <TouchableOpacity
            activeOpacity={0.8}
            onPress={openEditModal}
            style={[
              styles.editPillBtn,
              {
                backgroundColor: isDark ? '#172554' : DESIGN_TOKENS.softIndigo
              }
            ]}
            accessibilityRole="button"
            accessibilityLabel="Edit business profile"
          >
            <Edit3 size={13} strokeWidth={2.1} color={SETTINGS_BLUE} />
            <Text style={[styles.editPillText, { fontSize: rf(12), color: SETTINGS_BLUE }]}>
              Edit
            </Text>
          </TouchableOpacity>
        </View>
      </View>

      <View>
        <SettingsSectionLabel label="Payments & Knowledge" />
        <SettingsGroupCard>
          <SettingsNavRow
            title="GSTIN & Direct UPI ID"
            subtitle={upiSubtitle}
            icon={
              <IndianRupee
                size={18}
                strokeWidth={2}
                color={isDark ? '#4ADE80' : '#16A34A'}
              />
            }
            iconBackground={isDark ? '#052E16' : DESIGN_TOKENS.statusActiveBg}
            onPress={() => setUpiModalOpen(true)}
          />
          <SettingsDivider />
          <SettingsNavRow
            title="AI Knowledge Base & Price List"
            subtitle="Upload price lists, PDFs, photos or notes"
            icon={
              <BookOpen
                size={18}
                strokeWidth={2}
                color={isDark ? '#FBBF24' : '#D97706'}
              />
            }
            iconBackground={isDark ? '#451A03' : DESIGN_TOKENS.statusPendingBg}
            onPress={() => appNav.navigate('KnowledgeBase')}
          />
          <SettingsDivider />
          <SettingsNavRow
            title="Connected Apps"
            subtitle={
              totalAppsCount > 0
                ? `${connectedAppsCount} of ${totalAppsCount} connected · Meta, WhatsApp & CRM`
                : 'Meta, WhatsApp, Google, Shopify & CRM'
            }
            icon={
              <Link2
                size={18}
                strokeWidth={2}
                color={isDark ? '#93C5FD' : SETTINGS_BLUE}
              />
            }
            iconBackground={isDark ? '#172554' : DESIGN_TOKENS.softIndigo}
            onPress={() => appNav.navigate('Apps')}
          />
        </SettingsGroupCard>
      </View>

      <View>
        <SettingsSectionLabel label="AI Reply Language" />
        <SettingsGroupCard style={styles.appearanceCard}>
          <View style={styles.langHeaderRow}>
            <Languages size={16} strokeWidth={2} color={SETTINGS_BLUE} />
            <Text
              style={[
                styles.appearanceTitle,
                { fontSize: rf(14.5), color: colors.textPrimary }
              ]}
            >
              WhatsApp &amp; Jeenu Reply Language
            </Text>
          </View>
          <View
            style={[
              styles.segmentedTrack,
              {
                backgroundColor: isDark ? '#18181B' : DESIGN_TOKENS.canvas,
                borderColor: colors.border
              }
            ]}
          >
            {REPLY_LANGUAGE_PRESETS.map((preset) => {
              const active = activeLanguagePreset === preset.key;
              return (
                <TouchableOpacity
                  key={preset.key}
                  activeOpacity={0.8}
                  disabled={replyLanguageMutation.isPending}
                  onPress={() => {
                    lightTap();
                    replyLanguageMutation.mutate(preset);
                  }}
                  style={[
                    styles.segmentPill,
                    active ? styles.segmentPillActive : undefined
                  ]}
                  accessibilityRole="button"
                  accessibilityState={{ selected: active }}
                >
                  <Text
                    numberOfLines={1}
                    style={[
                      styles.segmentLabel,
                      {
                        fontSize: rf(12.2),
                        color: active ? '#FFFFFF' : colors.textSecondary
                      }
                    ]}
                  >
                    {preset.label}
                  </Text>
                </TouchableOpacity>
              );
            })}
          </View>
        </SettingsGroupCard>
      </View>

      <View>
        <SettingsSectionLabel label="Subscription & Automation" />
        <SettingsGroupCard>
          <SettingsNavRow
            title="Active Plan"
            subtitle={`${planBadgeLabel} · Monthly usage & upgrades`}
            icon={
              <CreditCard
                size={18}
                strokeWidth={2}
                color={isDark ? '#60A5FA' : SETTINGS_BLUE}
              />
            }
            iconBackground={isDark ? '#1E293B' : DESIGN_TOKENS.softIndigo}
            onPress={() => appNav.navigate('SubscriptionPlans')}
          />
          <SettingsDivider />
          <SettingsNavRow
            title="Switch Business Workspace"
            subtitle={`Current: ${activeTenant?.businessName ?? 'Select workspace'}`}
            icon={
              <ArrowLeftRight
                size={18}
                strokeWidth={2}
                color={isDark ? '#93C5FD' : SETTINGS_BLUE}
              />
            }
            iconBackground={isDark ? '#1E293B' : DESIGN_TOKENS.softIndigo}
            onPress={() => setSwitcherOpen(true)}
          />
          <SettingsDivider />
          <SettingsNavRow
            title="AI Assistant & Skills"
            subtitle="Auto-reply rules, lead qualifier & billing bots"
            icon={
              <Bot
                size={18}
                strokeWidth={2}
                color={isDark ? '#A78BFA' : '#7C3AED'}
              />
            }
            iconBackground={isDark ? '#2E1065' : '#F5F3FF'}
            onPress={() => appNav.navigate('BotConfig')}
          />
          <SettingsDivider />
          <SettingsNavRow
            title="Custom AI Playbooks"
            subtitle="Catalog rules & business instructions"
            icon={
              <Sparkles
                size={18}
                strokeWidth={2}
                color={isDark ? '#93C5FD' : SETTINGS_BLUE}
              />
            }
            iconBackground={isDark ? '#172554' : DESIGN_TOKENS.softIndigo}
            onPress={() => appNav.navigate('TenantSkills')}
          />
        </SettingsGroupCard>
      </View>

      <View>
        <SettingsSectionLabel label="Preferences" />
        <SettingsGroupCard style={styles.appearanceCard}>
          <View style={styles.appearanceHeader}>
            <Text
              style={[
                styles.appearanceTitle,
                { fontSize: rf(15), color: colors.textPrimary }
              ]}
            >
              Appearance
            </Text>
            <Text
              numberOfLines={2}
              style={[styles.appearanceSub, { fontSize: rf(12.5) }]}
            >
              Choose System, Light, or Dark mode
            </Text>
          </View>

          <View
            style={[
              styles.segmentedTrack,
              {
                backgroundColor: isDark ? '#18181B' : DESIGN_TOKENS.canvas,
                borderColor: colors.border
              }
            ]}
          >
            {THEME_OPTIONS.map((option) => {
              const active = themeMode === option.value;
              const iconColor = active ? '#FFFFFF' : colors.textSecondary;
              return (
                <TouchableOpacity
                  key={option.value}
                  activeOpacity={0.8}
                  onPress={() => {
                    lightTap();
                    setThemeMode(option.value);
                  }}
                  style={[
                    styles.segmentPill,
                    active ? styles.segmentPillActive : undefined
                  ]}
                  accessibilityRole="button"
                  accessibilityState={{ selected: active }}
                >
                  {option.value === 'system' ? (
                    <Monitor size={14} strokeWidth={2.1} color={iconColor} />
                  ) : option.value === 'light' ? (
                    <Sun size={14} strokeWidth={2.1} color={iconColor} />
                  ) : (
                    <Moon size={14} strokeWidth={2.1} color={iconColor} />
                  )}
                  <Text
                    style={[
                      styles.segmentLabel,
                      {
                        fontSize: rf(13),
                        color: active ? '#FFFFFF' : colors.textSecondary
                      }
                    ]}
                  >
                    {option.label}
                  </Text>
                </TouchableOpacity>
              );
            })}
          </View>

          <SettingsDivider />

          <View style={styles.simpleModeRow}>
            <View style={styles.simpleModeTextCol}>
              <Text
                style={[
                  styles.appearanceTitle,
                  { fontSize: rf(15), color: colors.textPrimary }
                ]}
              >
                Simple Mode
              </Text>
              <Text style={[styles.appearanceSub, { fontSize: rf(12.5) }]}>
                Show fewer options on Home for faster daily use
              </Text>
            </View>
            <Switch
              value={simpleMode}
              onValueChange={(next) => {
                lightTap();
                setSimpleMode(next);
              }}
              trackColor={{ false: colors.border, true: '#93C5FD' }}
              thumbColor={simpleMode ? SETTINGS_BLUE : '#FFFFFF'}
              accessibilityLabel="Toggle Simple Mode"
            />
          </View>
        </SettingsGroupCard>
      </View>

      <TouchableOpacity
        activeOpacity={0.78}
        onPress={() => {
          lightTap();
          void signOut();
        }}
        style={[
          styles.logoutBtn,
          {
            backgroundColor: isDark ? '#2D1215' : '#FEF2F2',
            borderColor: isDark ? '#7F1D1D' : '#FECACA'
          }
        ]}
        accessibilityRole="button"
        accessibilityLabel="Log Out"
      >
        <LogOut
          size={18}
          strokeWidth={2.1}
          color={isDark ? '#F87171' : '#DC2626'}
        />
        <Text
          style={[
            styles.logoutText,
            {
              fontSize: rf(15),
              color: isDark ? '#F87171' : '#DC2626'
            }
          ]}
        >
          Log Out
        </Text>
      </TouchableOpacity>

      <ModalSheet
        visible={editBusinessOpen}
        title="Edit Business Profile"
        onClose={() => {
          if (!saveBusinessMutation.isPending) {
            setEditBusinessOpen(false);
          }
        }}
        footer={
          <View style={styles.editModalFooter}>
            <Button
              label="Cancel"
              variant="outline"
              disabled={saveBusinessMutation.isPending}
              onPress={() => setEditBusinessOpen(false)}
              style={styles.flexOne}
            />
            <Button
              label="Save Changes"
              variant="primary"
              loading={saveBusinessMutation.isPending}
              disabled={saveBusinessMutation.isPending}
              onPress={() => saveBusinessMutation.mutate()}
              style={styles.flexOne}
            />
          </View>
        }
      >
        <View style={styles.editModalBody}>
          <Input
            label="Business / Shop Name"
            value={editBusinessName}
            onChangeText={setEditBusinessName}
            placeholder="Sri Murugan Maligai"
          />
          <Input
            label="Business Category"
            value={editCategory}
            onChangeText={setEditCategory}
            placeholder="Grocery & Retail"
          />
          <Input
            label="City"
            value={editCity}
            onChangeText={setEditCity}
            placeholder="Madurai"
          />
          <Input
            label="GSTIN (Optional)"
            value={editGstin}
            onChangeText={setEditGstin}
            autoCapitalize="characters"
            placeholder="33AABCS1429B1Z1"
          />
        </View>
      </ModalSheet>

      <WorkspaceSwitcherSheet
        visible={switcherOpen}
        onClose={() => setSwitcherOpen(false)}
      />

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
    </ScreenWrapper>
  );
}

const styles = StyleSheet.create({
  flexOne: {
    flex: 1
  },
  tabHeaderBar: {
    paddingHorizontal: 16,
    paddingTop: 12,
    paddingBottom: 12,
    borderBottomWidth: 1
  },
  tabHeaderTitle: {
    fontFamily: FONT_FAMILY.bold
  },
  headerBar: {
    height: 56,
    paddingHorizontal: 14,
    borderBottomWidth: 1,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10
  },
  headerActionBtn: {
    width: 44,
    height: 44,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
    flexShrink: 0
  },
  headerTitle: {
    flex: 1,
    fontFamily: FONT_FAMILY.bold,
    letterSpacing: -0.2
  },
  scrollContent: {
    gap: 16,
    paddingBottom: 32
  },
  businessHeroCard: {
    borderRadius: 16,
    borderWidth: 1,
    padding: 14
  },
  heroTopRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12
  },
  shopAvatarCircle: {
    width: 48,
    height: 48,
    borderRadius: 24,
    backgroundColor: DESIGN_TOKENS.primary,
    alignItems: 'center',
    justifyContent: 'center'
  },
  shopAvatarText: {
    color: '#FFFFFF',
    fontFamily: FONT_FAMILY.bold
  },
  heroInfoCol: {
    flex: 1,
    gap: 2
  },
  heroShopName: {
    fontFamily: FONT_FAMILY.bold
  },
  heroMeta: {
    fontFamily: FONT_FAMILY.medium
  },
  editPillBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    borderRadius: 999,
    paddingHorizontal: 12,
    paddingVertical: 7
  },
  editPillText: {
    fontFamily: FONT_FAMILY.bold
  },
  appearanceCard: {
    padding: 14,
    gap: 12
  },
  langHeaderRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8
  },
  appearanceHeader: {
    gap: 2
  },
  appearanceTitle: {
    fontFamily: FONT_FAMILY.semibold
  },
  appearanceSub: {
    fontFamily: FONT_FAMILY.regular,
    color: '#64748B'
  },
  segmentedTrack: {
    flexDirection: 'row',
    borderRadius: 12,
    borderWidth: 1,
    padding: 4,
    gap: 4
  },
  segmentPill: {
    flex: 1,
    minHeight: 40,
    borderRadius: 9,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    paddingHorizontal: 6
  },
  segmentPillActive: {
    backgroundColor: SETTINGS_BLUE
  },
  segmentLabel: {
    fontFamily: FONT_FAMILY.semibold
  },
  simpleModeRow: {
    minHeight: 44,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 12
  },
  simpleModeTextCol: {
    flex: 1,
    gap: 2
  },
  logoutBtn: {
    height: 50,
    borderRadius: 14,
    borderWidth: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    marginTop: 4
  },
  logoutText: {
    fontFamily: FONT_FAMILY.semibold
  },
  editModalBody: {
    gap: 12
  },
  editModalFooter: {
    flexDirection: 'row',
    gap: 10
  }
});
