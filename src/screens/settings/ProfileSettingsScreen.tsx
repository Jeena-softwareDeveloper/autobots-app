import type { BottomTabScreenProps } from '@react-navigation/bottom-tabs';
import { type CompositeScreenProps, useNavigation } from '@react-navigation/native';
import type {
  NativeStackNavigationProp,
  NativeStackScreenProps
} from '@react-navigation/native-stack';
import { useMutation, useQuery } from '@tanstack/react-query';
import {
  BookOpen,
  Bot,
  Building2,
  ChevronRight,
  CreditCard,
  IndianRupee,
  Link2,
  LogOut,
  MessageSquare,
  Mic,
  Users
} from 'lucide-react-native';
import React, { useMemo, useState } from 'react';
import { Pressable, Text, TouchableOpacity, View } from 'react-native';
import { EmailVerifyBanner } from '../../components/auth/EmailVerifyBanner';
import { AppHeader } from '../../components/layout/AppHeader';
import { SafeBottomContainer } from '../../components/layout/SafeBottomContainer';
import { ScreenWrapper } from '../../components/layout/ScreenWrapper';
import { WorkspaceSwitcherSheet } from '../../components/settings/WorkspaceSwitcherSheet';
import { Avatar } from '../../components/ui/Avatar';
import { Button } from '../../components/ui/Button';
import { Card } from '../../components/ui/Card';
import { Input } from '../../components/ui/Input';
import { COLORS } from '../../config/theme';
import { useAppTheme } from '../../theme/useAppTheme';
import type { ThemeMode } from '../../theme/themePalette';
import { errorPulse, lightTap, successPulse } from '../../native/haptics';
import type {
  AppStackParamList,
  MainTabParamList
} from '../../navigation/navigationTypes';
import { profileService } from '../../services/profileService';
import { recoveryService } from '../../services/recoveryService';
import { tenantService } from '../../services/tenantService';
import { useAuthStore } from '../../store/authStore';
import { useTenantStore } from '../../store/tenantStore';
import { useToastStore } from '../../store/toastStore';
import type { PreferredLanguage } from '../../types/auth.types';
import { formatPaiseToInr } from '../../utils/currency';
import { formatDisplayPhone } from '../../utils/phone';
import { updateProfileSchema } from '../../validations/auth.validation';

type StackProfileProps = NativeStackScreenProps<
  AppStackParamList,
  'ProfileSettings'
>;
type TabProfileProps = CompositeScreenProps<
  BottomTabScreenProps<MainTabParamList, 'ProfileTab'>,
  NativeStackScreenProps<AppStackParamList>
>;
type Props = StackProfileProps | TabProfileProps;

const LANGUAGE_OPTIONS: Array<{ value: PreferredLanguage; label: string }> = [
  { value: 'ta', label: 'Tamil (தமிழ்)' },
  { value: 'en', label: 'English' }
];

export function ProfileSettingsScreen({
  route
}: Props): React.JSX.Element {
  const isTabMode = route.name === 'ProfileTab';
  const appNav = useNavigation<NativeStackNavigationProp<AppStackParamList>>();
  const profile = useAuthStore((s) => s.profile);
  const updateProfile = useAuthStore((s) => s.updateProfile);
  const signOut = useAuthStore((s) => s.signOut);
  const activeTenantId = useTenantStore((s) => s.activeTenantId);
  const activeTenant = useTenantStore((s) => s.activeTenant);
  const showToast = useToastStore((s) => s.showToast);

  const { mode: themeMode, setMode: setThemeMode } = useAppTheme();
  const [fullName, setFullName] = useState(profile?.fullName ?? '');
  const [email, setEmail] = useState(profile?.email ?? '');
  const [preferredLanguage, setPreferredLanguage] = useState<PreferredLanguage>(
    profile?.preferredLanguage ?? 'ta'
  );
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [switcherOpen, setSwitcherOpen] = useState(false);

  const summaryQuery = useQuery({
    queryKey: ['dashboard-summary', activeTenantId],
    queryFn: () => tenantService.getDashboardSummary(),
    enabled: Boolean(activeTenantId),
    staleTime: 15000
  });

  const oauthQuery = useQuery({
    queryKey: ['oauth-connections', activeTenantId],
    queryFn: () => tenantService.getOAuthConnections(),
    enabled: Boolean(activeTenantId),
    staleTime: 15000
  });

  const recoveryQuery = useQuery({
    queryKey: ['recovery-summary', activeTenantId],
    queryFn: () => recoveryService.getSummary(),
    enabled: Boolean(activeTenantId),
    staleTime: 15000
  });

  const connectedAppsCount = useMemo(
    () =>
      (oauthQuery.data ?? []).filter((conn) => conn.status === 'CONNECTED')
        .length,
    [oauthQuery.data]
  );

  const updateMutation = useMutation({
    mutationFn: profileService.updateMe,
    onSuccess: (updated) => {
      successPulse();
      updateProfile(updated);
      showToast({ type: 'success', message: 'Profile updated' });
    },
    onError: (error: Error) => {
      errorPulse();
      showToast({ type: 'error', message: error.message });
    }
  });

  const handleSave = (): void => {
    const parsed = updateProfileSchema.safeParse({
      fullName,
      email: email.trim() || null,
      preferredLanguage
    });

    if (!parsed.success) {
      const nextErrors: Record<string, string> = {};
      for (const issue of parsed.error.issues) {
        nextErrors[String(issue.path[0] ?? 'form')] = issue.message;
      }
      setErrors(nextErrors);
      return;
    }

    setErrors({});
    updateMutation.mutate(parsed.data);
  };

  const navigateModule = (
    tab: 'LeadsTab' | 'InboxTab' | 'BillingTab' | 'RecoveryTab'
  ): void => {
    lightTap();
    appNav.navigate('MainTabs', { screen: tab });
  };

  const unreadChats = summaryQuery.data?.unreadConversations ?? 0;
  const totalLeads = summaryQuery.data?.totalLeads ?? 0;
  const overduePaise = recoveryQuery.data?.overdueTotalPaise ?? '0';

  const actionButtons = (
    <View className="flex-row gap-2.5">
      <Button
        label="Sign Out"
        variant="outline"
        leftIcon={<LogOut size={16} color={COLORS.danger} />}
        onPress={() => void signOut()}
        className="flex-1"
      />
      <Button
        label="Save Profile"
        variant="primary"
        loading={updateMutation.isPending}
        onPress={handleSave}
        className="flex-[1.5]"
      />
    </View>
  );

  return (
    <ScreenWrapper
      edges={['top', 'bottom']}
      scrollable
      keyboardAvoiding
      className="bg-[#F8FAFC]"
      header={
        isTabMode ? (
          <AppHeader
            variant="workspace"
            subtitle={activeTenant?.planStatus ?? 'TRIAL'}
            onPressWorkspace={() => setSwitcherOpen(true)}
            onPressSettings={() => appNav.navigate('BotConfig')}
          />
        ) : (
          <AppHeader
            variant="contextual"
            title="Profile & Workspace"
            onBack={() => appNav.goBack()}
          />
        )
      }
      bottomBar={
        isTabMode ? undefined : (
          <SafeBottomContainer>{actionButtons}</SafeBottomContainer>
        )
      }
      contentClassName="gap-4 bg-[#F8FAFC] pb-8"
    >
      <EmailVerifyBanner />

      <Card className="flex-row items-center">
        <Avatar
          fullName={profile?.fullName}
          avatarUrl={profile?.avatarUrl}
          size="lg"
        />
        <View className="ml-3.5 flex-1">
          <Text className="font-heading-bold text-base text-ink">
            {profile?.fullName || 'Business Owner'}
          </Text>
          <Text className="font-sans text-xs text-secondary">
            {profile?.phone
              ? formatDisplayPhone(profile.phone)
              : profile?.email ?? ''}
          </Text>
        </View>
      </Card>

      <View className="gap-2">
        <Text
          style={{ fontSize: 13, fontWeight: '700' }}
          className="px-0.5 text-[#0F172A]"
        >
          Business Modules
        </Text>
        <View className="flex-row flex-wrap gap-2.5">
          <Pressable
            onPress={() => navigateModule('LeadsTab')}
            style={({ pressed }) => (pressed ? { opacity: 0.78 } : undefined)}
            className="min-w-[47%] flex-1 rounded-2xl border border-[#E2E8F0] bg-white p-3.5"
            accessibilityRole="button"
          >
            <View className="flex-row items-center justify-between">
              <View className="h-9 w-9 items-center justify-center rounded-xl bg-[#EFF6FF]">
                <Users size={18} strokeWidth={2} color="#2563EB" />
              </View>
              <Text
                style={{ fontSize: 15, fontWeight: '700', fontVariant: ['tabular-nums'] }}
                className="text-[#0F172A]"
              >
                {totalLeads}
              </Text>
            </View>
            <Text style={{ fontSize: 13.5, fontWeight: '600' }} className="mt-2.5 text-[#0F172A]">
              Leads Radar
            </Text>
            <Text style={{ fontSize: 11.5 }} className="text-[#64748B]">
              Prospects & outreach
            </Text>
          </Pressable>

          <Pressable
            onPress={() => navigateModule('InboxTab')}
            style={({ pressed }) => (pressed ? { opacity: 0.78 } : undefined)}
            className="min-w-[47%] flex-1 rounded-2xl border border-[#E2E8F0] bg-white p-3.5"
            accessibilityRole="button"
          >
            <View className="flex-row items-center justify-between">
              <View className="h-9 w-9 items-center justify-center rounded-xl bg-[#ECFDF5]">
                <MessageSquare size={18} strokeWidth={2} color="#16A34A" />
              </View>
              <Text
                style={{ fontSize: 15, fontWeight: '700', fontVariant: ['tabular-nums'] }}
                className={unreadChats > 0 ? 'text-[#2563EB]' : 'text-[#0F172A]'}
              >
                {unreadChats}
              </Text>
            </View>
            <Text style={{ fontSize: 13.5, fontWeight: '600' }} className="mt-2.5 text-[#0F172A]">
              WhatsApp Chats
            </Text>
            <Text style={{ fontSize: 11.5 }} className="text-[#64748B]">
              {unreadChats > 0 ? `${unreadChats} unread` : 'AI inbox'}
            </Text>
          </Pressable>

          <Pressable
            onPress={() => navigateModule('BillingTab')}
            style={({ pressed }) => (pressed ? { opacity: 0.78 } : undefined)}
            className="min-w-[47%] flex-1 rounded-2xl border border-[#E2E8F0] bg-white p-3.5"
            accessibilityRole="button"
          >
            <View className="h-9 w-9 items-center justify-center rounded-xl bg-[#EFF6FF]">
              <Mic size={18} strokeWidth={2} color="#2563EB" />
            </View>
            <Text style={{ fontSize: 13.5, fontWeight: '600' }} className="mt-2.5 text-[#0F172A]">
              Voice Billing
            </Text>
            <Text style={{ fontSize: 11.5 }} className="text-[#64748B]">
              Invoices & PDF bills
            </Text>
          </Pressable>

          <Pressable
            onPress={() => navigateModule('RecoveryTab')}
            style={({ pressed }) => (pressed ? { opacity: 0.78 } : undefined)}
            className="min-w-[47%] flex-1 rounded-2xl border border-[#E2E8F0] bg-white p-3.5"
            accessibilityRole="button"
          >
            <View className="flex-row items-center justify-between">
              <View className="h-9 w-9 items-center justify-center rounded-xl bg-[#FFF7ED]">
                <IndianRupee size={18} strokeWidth={2} color="#D97706" />
              </View>
              <Text
                numberOfLines={1}
                style={{ fontSize: 12.5, fontWeight: '700', fontVariant: ['tabular-nums'] }}
                className="text-[#0F172A]"
              >
                {formatPaiseToInr(overduePaise)}
              </Text>
            </View>
            <Text style={{ fontSize: 13.5, fontWeight: '600' }} className="mt-2.5 text-[#0F172A]">
              Dues & UPI
            </Text>
            <Text style={{ fontSize: 11.5 }} className="text-[#64748B]">
              Overdue vasool
            </Text>
          </Pressable>
        </View>
      </View>

      <View className="gap-2">
        <Text
          style={{ fontSize: 13, fontWeight: '700' }}
          className="px-0.5 text-[#0F172A]"
        >
          Workspace & Automation
        </Text>

        <Card
          onPress={() => {
            lightTap();
            appNav.navigate('SubscriptionPlans');
          }}
        >
          <View className="flex-row items-center justify-between">
            <View className="flex-1 flex-row items-center pr-2">
              <CreditCard size={18} color={COLORS.primary} />
              <View className="ml-3 flex-1">
                <Text className="font-sans-semibold text-sm text-ink">
                  Subscription & Billing
                </Text>
                <Text className="font-sans text-xs text-secondary">
                  Plan status: {activeTenant?.planStatus ?? 'TRIAL'} • View quotas or upgrade
                </Text>
              </View>
            </View>
            <ChevronRight size={18} color={COLORS.textMuted} />
          </View>
        </Card>

        <Card
          onPress={() => {
            lightTap();
            appNav.navigate('OAuthConnections');
          }}
        >
          <View className="flex-row items-center justify-between">
            <View className="flex-1 flex-row items-center pr-2">
              <Link2 size={18} color={COLORS.primary} />
              <View className="ml-3 flex-1">
                <Text className="font-sans-semibold text-sm text-ink">
                  Connected Channels
                </Text>
                <Text className="font-sans text-xs text-secondary">
                  {connectedAppsCount} linked • WhatsApp, Meta Ads & Direct UPI
                </Text>
              </View>
            </View>
            <ChevronRight size={18} color={COLORS.textMuted} />
          </View>
        </Card>

        <Card
          onPress={() => {
            lightTap();
            appNav.navigate('BotConfig');
          }}
        >
          <View className="flex-row items-center justify-between">
            <View className="flex-1 flex-row items-center pr-2">
              <Bot size={18} color={COLORS.primary} />
              <View className="ml-3 flex-1">
                <Text className="font-sans-semibold text-sm text-ink">
                  Jeenu Bot Settings
                </Text>
                <Text className="font-sans text-xs text-secondary">
                  Auto-outreach, AI closer & payment reminders
                </Text>
              </View>
            </View>
            <ChevronRight size={18} color={COLORS.textMuted} />
          </View>
        </Card>

        <Card
          onPress={() => {
            lightTap();
            appNav.navigate('KnowledgeBase');
          }}
        >
          <View className="flex-row items-center justify-between">
            <View className="flex-1 flex-row items-center pr-2">
              <BookOpen size={18} color={COLORS.primary} />
              <View className="ml-3 flex-1">
                <Text className="font-sans-semibold text-sm text-ink">
                  Knowledge Base
                </Text>
                <Text className="font-sans text-xs text-secondary">
                  Price lists, catalogs & FAQs for Jeenu AI
                </Text>
              </View>
            </View>
            <ChevronRight size={18} color={COLORS.textMuted} />
          </View>
        </Card>

        <Card>
          <View className="gap-2.5">
            <View>
              <Text className="font-sans-semibold text-sm text-ink">
                Appearance
              </Text>
              <Text className="font-sans text-xs text-secondary">
                Choose System, Light, or Dark theme
              </Text>
            </View>
            <View className="flex-row gap-2">
              {(['system', 'light', 'dark'] as ThemeMode[]).map((option) => {
                const active = themeMode === option;
                const label =
                  option === 'system' ? 'System' : option === 'light' ? 'Light' : 'Dark';
                return (
                  <Pressable
                    key={option}
                    onPress={() => {
                      lightTap();
                      setThemeMode(option);
                    }}
                    className={`min-h-[38px] flex-1 items-center justify-center rounded-xl border ${
                      active
                        ? 'border-[#0066FF] bg-[#EFF6FF]'
                        : 'border-[#E2E8F0] bg-[#F8FAFC]'
                    }`}
                    accessibilityRole="button"
                  >
                    <Text
                      style={{ fontSize: 12.5, fontWeight: '600' }}
                      className={active ? 'text-[#0066FF]' : 'text-[#475569]'}
                    >
                      {label}
                    </Text>
                  </Pressable>
                );
              })}
            </View>
          </View>
        </Card>

        <Card onPress={() => setSwitcherOpen(true)}>
          <View className="flex-row items-center justify-between">
            <View className="flex-1 flex-row items-center pr-2">
              <Building2 size={18} color={COLORS.primary} />
              <View className="ml-3 flex-1">
                <Text className="font-sans-semibold text-sm text-ink">
                  Active Workspace: {activeTenant?.businessName ?? 'None'}
                </Text>
                <Text className="font-sans text-xs text-secondary">
                  Tap to switch business workspace
                </Text>
              </View>
            </View>
            <ChevronRight size={18} color={COLORS.textMuted} />
          </View>
        </Card>
      </View>

      <Card className="gap-3.5">
        <Input
          label="Full Name"
          value={fullName}
          onChangeText={setFullName}
          placeholder="Your name"
          error={errors['fullName']}
        />
        <Input
          label="Email Address (Optional)"
          value={email}
          onChangeText={setEmail}
          keyboardType="email-address"
          autoCapitalize="none"
          placeholder="owner@business.in"
          error={errors['email']}
        />

        <View>
          <Text className="mb-1.5 font-sans-medium text-sm text-ink">
            Preferred Language
          </Text>
          <View className="flex-row gap-2.5">
            {LANGUAGE_OPTIONS.map((opt) => {
              const active = preferredLanguage === opt.value;
              return (
                <TouchableOpacity
                  key={opt.value}
                  onPress={() => {
                    lightTap();
                    setPreferredLanguage(opt.value);
                  }}
                  className={`min-h-[44px] flex-1 items-center justify-center rounded-xl border ${
                    active
                      ? 'border-primary bg-primary'
                      : 'border-border bg-canvas'
                  }`}
                  accessibilityRole="button"
                >
                  <Text
                    className={`font-sans-semibold text-xs ${
                      active ? 'text-white' : 'text-secondary'
                    }`}
                  >
                    {opt.label}
                  </Text>
                </TouchableOpacity>
              );
            })}
          </View>
        </View>
      </Card>

      {isTabMode ? <View className="pt-1">{actionButtons}</View> : null}

      <WorkspaceSwitcherSheet
        visible={switcherOpen}
        onClose={() => setSwitcherOpen(false)}
      />
    </ScreenWrapper>
  );
}
