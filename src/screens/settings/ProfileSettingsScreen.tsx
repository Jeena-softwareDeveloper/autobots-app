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
  Link2,
  LogOut,
  Sparkles
} from 'lucide-react-native';
import React, { useState } from 'react';
import { ScrollView, StyleSheet, Switch, Text, TouchableOpacity, View } from 'react-native';
import { EmailVerifyBanner } from '../../components/auth/EmailVerifyBanner';
import { ScreenWrapper } from '../../components/layout/ScreenWrapper';
import {
  SETTINGS_BLUE,
  SettingsDivider,
  SettingsGroupCard,
  SettingsNavRow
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
import { tenantService } from '../../services/tenantService';
import { useAuthStore } from '../../store/authStore';
import { useTenantStore } from '../../store/tenantStore';
import { useToastStore } from '../../store/toastStore';
import { useUiPreferencesStore } from '../../store/uiPreferencesStore';
import { useResponsiveScale } from '../../theme/responsive';
import { CARD_ELEVATION, DESIGN_TOKENS } from '../../theme/tokens';
import { FONT_FAMILY } from '../../theme/typography';
import { useAppTheme } from '../../theme/useAppTheme';

type StackProfileProps = NativeStackScreenProps<
  AppStackParamList,
  'ProfileSettings'
>;
type TabProfileProps = CompositeScreenProps<
  BottomTabScreenProps<MainTabParamList, 'ProfileTab'>,
  NativeStackScreenProps<AppStackParamList>
>;
type Props = StackProfileProps | TabProfileProps;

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
  const signOut = useAuthStore((s) => s.signOut);
  const activeTenantId = useTenantStore((s) => s.activeTenantId);
  const activeTenant = useTenantStore((s) => s.activeTenant);
  const setTenants = useTenantStore((s) => s.setTenants);
  const showToast = useToastStore((s) => s.showToast);
  const simpleMode = useUiPreferencesStore((s) => s.simpleMode);
  const setSimpleMode = useUiPreferencesStore((s) => s.setSimpleMode);
  const { colors, isDark } = useAppTheme();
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
  const [editBusinessDetails, setEditBusinessDetails] = useState(
    activeTenant?.businessDetails ?? ''
  );

  const upiQuery = useQuery({
    queryKey: ['upi-config', activeTenantId],
    queryFn: () => tenantService.getUpiConfig(),
    enabled: Boolean(activeTenantId),
    staleTime: 15000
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
        businessDetails: editBusinessDetails.trim() || undefined,
        city: editCity.trim() || undefined,
        gstin: editGstin.trim() || undefined,
        preferredLanguage: profile?.preferredLanguage ?? 'auto',
        currencyCode: activeTenant?.currencyCode ?? 'INR'
      });
      return tenantService.getMyTenants();
    },
    onSuccess: (tenants) => {
      successPulse();
      setTenants(tenants);
      queryClient.invalidateQueries({ queryKey: ['bot-config', activeTenantId] });
      queryClient.invalidateQueries({ queryKey: ['integrations-catalog', activeTenantId] });
      queryClient.invalidateQueries({ queryKey: ['dashboard-summary', activeTenantId] });
      setEditBusinessOpen(false);
      showToast({ type: 'success', message: 'Business profile & shop skills updated' });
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
    setEditBusinessDetails(activeTenant?.businessDetails ?? '');
    setEditBusinessOpen(true);
  };

  const locationSummary =
    [activeTenant?.city, activeTenant?.state].filter(Boolean).join(', ') || 'India';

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
            {activeTenant?.businessDetails ? (
              <Text
                numberOfLines={2}
                style={[styles.heroDetails, { fontSize: rf(12), color: colors.textMuted }]}
              >
                {activeTenant.businessDetails}
              </Text>
            ) : null}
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

      <SettingsGroupCard>
        <SettingsNavRow
          title="GSTIN & Direct UPI ID"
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
        <SettingsDivider />
        <SettingsNavRow
          title="Active Plan"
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
        <SettingsDivider />
        <View style={styles.simpleModeRowPad}>
          <Text
            style={[
              styles.appearanceTitle,
              { fontSize: rf(15), color: colors.textPrimary }
            ]}
          >
            Simple Mode
          </Text>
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
        <ScrollView
          style={styles.editModalScroll}
          contentContainerStyle={styles.editModalBody}
          keyboardShouldPersistTaps="handled"
          showsVerticalScrollIndicator={false}
        >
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
            label="Business Description"
            value={editBusinessDetails}
            onChangeText={setEditBusinessDetails}
            placeholder="What you sell or service (e.g. Tyre puncture, tubeless repair, 24x7 roadside service)"
            helperText="Tailors AI skills and app suggestions for your shop"
            multiline
            numberOfLines={3}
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
        </ScrollView>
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
  heroDetails: {
    marginTop: 2,
    fontFamily: FONT_FAMILY.regular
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
  langPillsWrap: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8
  },
  langPillItem: {
    borderRadius: 999,
    borderWidth: 1,
    paddingHorizontal: 13,
    paddingVertical: 8
  },
  simpleModeRowPad: {
    minHeight: 54,
    paddingHorizontal: 14,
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
  editModalScroll: {
    maxHeight: 430
  },
  editModalBody: {
    gap: 12,
    paddingBottom: 4
  },
  editModalFooter: {
    flexDirection: 'row',
    gap: 10
  }
});
