import {
  ArrowUpRight,
  CheckCircle2,
  Compass,
  FileText,
  Flame,
  IndianRupee,
  Megaphone,
  MessageSquare,
  Plug,
  Send,
  Sparkles,
  Users
} from 'lucide-react-native';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import React, { useState } from 'react';
import {
  ActivityIndicator,
  Linking,
  Pressable,
  Text,
  TextInput,
  View
} from 'react-native';
import { errorPulse, lightTap, successPulse } from '../../native/haptics';
import { launchOAuthFlow } from '../../native/oauthBrowser';
import { billingService } from '../../services/billingService';
import { integrationsService } from '../../services/integrationsService';
import { jeenuService } from '../../services/jeenuService';
import { leadService } from '../../services/leadService';
import { recoveryService } from '../../services/recoveryService';
import { tenantService } from '../../services/tenantService';
import { useTenantStore } from '../../store/tenantStore';
import { useToastStore } from '../../store/toastStore';
import { CARD_ELEVATION, DESIGN_TOKENS } from '../../theme/tokens';
import { useAppTheme } from '../../theme/useAppTheme';
import type { Invoice, VoiceParseDraft } from '../../types/billing.types';
import type { IntegrationAuthType } from '../../types/integrations.types';
import type {
  ConnectAppAlternative,
  GenerativeUiWidgetData,
  GuidedQuestionItem,
  InvalidateScreenTarget,
  MetaAdCampaignResult
} from '../../types/jeenu.types';
import type { Lead } from '../../types/lead.types';
import type { RecoveryDueItem } from '../../types/recovery.types';
import type { DashboardSummary } from '../../types/tenant.types';
import { formatPaiseToInr } from '../../utils/currency';
import { formatIsoDateInput, formatShortDate } from '../../utils/date';
import { normalizeIndianPhone } from '../../utils/phone';
import { ActionPreviewCard } from './ActionPreviewCard';
import { TaskMenuCard, type TaskMenuItem } from './FormattedBotMessage';
import { GenerativeUiCard } from './GenerativeUiCard';
import { GuidedQuestionsCard } from './GuidedQuestionsCard';

export type SkillKey =
  | 'dailyBrief'
  | 'discoverLeads'
  | 'hotLeads'
  | 'draftInvoice'
  | 'overdueDues'
  | 'sendUpiLinks';

export type SkillCardData =
  | {
    skill: 'dailyBrief';
    summary: DashboardSummary | null;
    leadsTodayCount: number;
    billedTodayPaise: string;
    overdueTotalPaise: string;
    overdueCount: number;
    collectedTodayPaise: string;
    metaConnected: boolean;
    whatsappConnected: boolean;
    upiConnected: boolean;
  }
  | {
    skill: 'discoverLeads';
    initialCategory: string;
    initialCity: string;
    alreadyQueued: boolean;
  }
  | {
    skill: 'hotLeads';
    leads: Lead[];
    filterLabel: string;
  }
  | {
    skill: 'draftInvoice';
    draft: VoiceParseDraft;
  }
  | {
    skill: 'metaAdCampaign';
    result: MetaAdCampaignResult;
    pendingActionId?: string | null;
  }
  | {
    skill: 'actionPreview';
    pendingActionId?: string | null;
    executed?: boolean;
    appKey: string;
    displayName: string;
    logoUrl?: string | null;
    actionKey: string;
    actionName: string;
    summaryTitle?: string;
    inputs: Record<string, unknown>;
    result?: Record<string, unknown> | null;
  }
  | {
    skill: 'socialPostPreview';
    pendingActionId?: string | null;
    displayName: string;
    actionName: string;
    payload: Record<string, unknown>;
  }
  | {
    skill: 'overdueDues';
    dues: RecoveryDueItem[];
    overdueTotalPaise: string;
    overdueCount: number;
  }
  | {
    skill: 'sendUpiLinks';
    dues: RecoveryDueItem[];
  }
  | {
    skill: 'connectApp';
    appKey: string;
    displayName: string;
    description: string;
    authType: IntegrationAuthType;
    hasPlatformCredentials: boolean;
    requestedGoal: string | null;
    searchQuery?: string | null;
    alternatives?: ConnectAppAlternative[];
    redirectPath?: string | null;
  }
  | {
    skill: 'actionIdeas';
    topic: string;
    ideas: Array<{
      title: string;
      impact: string;
      steps: string[];
      appRequired?: string | null;
      promptToExecute: string;
    }>;
  }
  | {
    skill: 'taskMenu';
    tasks: TaskMenuItem[];
    footerHint?: string;
  }
  | {
    skill: 'guidedQuestions';
    workflowKey: string;
    title: string;
    subtitle?: string;
    submitLabel?: string;
    questions: GuidedQuestionItem[];
  }
  | {
    skill: 'generativeUi';
    data: GenerativeUiWidgetData;
  };

export interface SkillActionCardProps {
  data: SkillCardData;
  onTriggerSkill: (skill: SkillKey) => void;
  onOpenLeads: () => void;
  onOpenLeadDetail: (leadId: string) => void;
  onOpenChat: (lead: Lead) => void;
  onOpenInvoice: (invoiceId: string) => void;
  onOpenDues: () => void;
  onOpenConnections: () => void;
  onOpenApps?: (appKey?: string, autoConnect?: boolean, searchQuery?: string) => void;
  onRunPrompt?: (prompt: string) => void;
  onMutationComplete?: (invalidateScreens?: InvalidateScreenTarget[]) => void;
  autoOpenGuided?: boolean;
  guidedInitiallySubmitted?: boolean;
  guidedOpenNonce?: number;
  onActionExecuted?: (pendingActionId: string) => void;
}

const PRESET_CATEGORIES = ['Hardware Shops', 'Textiles', 'Electricals', 'Clinics'];

function getShopInitials(name?: string): string {
  const parts = (name ?? '').trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) {
    return 'SM';
  }
  if (parts.length === 1) {
    return (parts[0] ?? 'SM').slice(0, 2).toUpperCase();
  }
  return `${parts[0]?.[0] ?? ''}${parts[1]?.[0] ?? ''}`.toUpperCase();
}

export function SkillActionCard({
  data,
  onTriggerSkill,
  onOpenLeads,
  onOpenLeadDetail,
  onOpenChat,
  onOpenInvoice,
  onOpenDues,
  onOpenConnections,
  onOpenApps,
  onRunPrompt,
  onMutationComplete,
  autoOpenGuided = false,
  guidedInitiallySubmitted = false,
  guidedOpenNonce = 0,
  onActionExecuted
}: SkillActionCardProps): React.JSX.Element {
  const queryClient = useQueryClient();
  const activeTenantId = useTenantStore((s) => s.activeTenantId);
  const activeTenant = useTenantStore((s) => s.activeTenant);
  const showToast = useToastStore((s) => s.showToast);
  const { colors, isDark } = useAppTheme();

  const cardSurfaceStyle = [
    CARD_ELEVATION,
    { backgroundColor: colors.surface, borderColor: colors.border }
  ];
  const nestedBoxStyle = {
    backgroundColor: isDark ? colors.elevated : '#F8FAFC',
    borderColor: colors.border
  };
  const softBlueBg = isDark ? '#172554' : '#EFF6FF';
  const softBlueBorder = isDark ? '#1E40AF' : '#BFDBFE';
  const softGreenBg = isDark ? '#14532D' : '#DCFCE7';
  const softGreenText = isDark ? '#86EFAC' : '#15803D';
  const softAmberBg = isDark ? '#451A03' : '#FEF3C7';
  const softAmberText = isDark ? '#FDE68A' : '#B45309';

  const upiQuery = useQuery({
    queryKey: ['upi-config', activeTenantId],
    queryFn: () => tenantService.getUpiConfig(),
    enabled: Boolean(activeTenantId) && data.skill === 'sendUpiLinks',
    staleTime: 15000
  });

  const [category, setCategory] = useState(
    data.skill === 'discoverLeads' ? data.initialCategory : ''
  );
  const [city, setCity] = useState(
    data.skill === 'discoverLeads' ? data.initialCity : ''
  );
  const [discoverBusy, setDiscoverBusy] = useState(false);
  const [discoverQueued, setDiscoverQueued] = useState(
    data.skill === 'discoverLeads' ? data.alreadyQueued : false
  );

  const [outreachBusy, setOutreachBusy] = useState(false);
  const [outreachSent, setOutreachSent] = useState(false);

  const [customerPhoneInput, setCustomerPhoneInput] = useState(
    data.skill === 'draftInvoice'
      ? data.draft.matchedLead?.contactPhone ?? data.draft.customer.contactPhone ?? ''
      : ''
  );
  const [invoiceBusy, setInvoiceBusy] = useState(false);
  const [createdInvoice, setCreatedInvoice] = useState<Invoice | null>(null);

  const [sentDueIds, setSentDueIds] = useState<Record<string, boolean>>({});
  const [paidDueIds, setPaidDueIds] = useState<Record<string, boolean>>({});
  const [sendingDueId, setSendingDueId] = useState<string | null>(null);
  const [markingPaidId, setMarkingPaidId] = useState<string | null>(null);
  const [sendingAllUpi, setSendingAllUpi] = useState(false);

  const [metaAdStatus, setMetaAdStatus] = useState<'PAUSED' | 'ACTIVE' | 'DRAFT'>(
    data.skill === 'metaAdCampaign' ? data.result.status : 'DRAFT'
  );
  const [metaAdBusy, setMetaAdBusy] = useState(false);
  const [connectAppBusy, setConnectAppBusy] = useState(false);
  const [connectAppConnected, setConnectAppConnected] = useState(false);
  const [busyOptionKey, setBusyOptionKey] = useState<string | null>(null);
  const [connectedOptionKeys, setConnectedOptionKeys] = useState<Record<string, boolean>>({});
  const [socialPostBusy, setSocialPostBusy] = useState(false);
  const [socialPostApproved, setSocialPostApproved] = useState(false);

  if (data.skill === 'connectApp') {
    const alternatives = data.alternatives ?? [];
    const hasMultipleOptions = alternatives.length > 1;
    const filterTerm = data.searchQuery ?? data.displayName;

    const handleQuickConnectOption = async (target: {
      appKey: string;
      displayName: string;
      authType: IntegrationAuthType;
    }): Promise<void> => {
      if (busyOptionKey || connectAppBusy) {
        return;
      }
      lightTap();
      if (target.authType !== 'OAUTH2') {
        if (onOpenApps) {
          onOpenApps(target.appKey, true, filterTerm);
        } else {
          onOpenConnections();
        }
        return;
      }

      setBusyOptionKey(target.appKey);
      setConnectAppBusy(true);
      try {
        const res = await integrationsService.connectApp(target.appKey);
        if (res.mode === 'CONNECTED') {
          setConnectedOptionKeys((prev) => ({ ...prev, [target.appKey]: true }));
          if (target.appKey === data.appKey) {
            setConnectAppConnected(true);
          }
          successPulse();
          void queryClient.invalidateQueries({
            queryKey: ['integrations-catalog', activeTenantId]
          });
          onMutationComplete?.();
          showToast({
            type: 'success',
            message: `${target.displayName} connected successfully`
          });
          if (data.requestedGoal && onRunPrompt) {
            onRunPrompt(data.requestedGoal);
          }
          return;
        }

        const redirectPath =
          res.redirectPath ??
          (target.appKey === 'google' ||
          target.appKey === 'gmail' ||
          target.appKey === 'google-sheets' ||
          target.appKey === 'google-calendar' ||
          data.redirectPath
            ? 'oauth-callback'
            : 'oauth/callback');
        const result = await launchOAuthFlow(
          res.authUrl || res.authorizationUrl,
          redirectPath
        );
        void queryClient.invalidateQueries({
          queryKey: ['integrations-catalog', activeTenantId]
        });
        if (result.status === 'connected') {
          setConnectedOptionKeys((prev) => ({ ...prev, [target.appKey]: true }));
          if (target.appKey === data.appKey) {
            setConnectAppConnected(true);
          }
          successPulse();
          onMutationComplete?.();
          showToast({
            type: 'success',
            message: `${target.displayName} connected successfully`
          });
          if (data.requestedGoal && onRunPrompt) {
            onRunPrompt(data.requestedGoal);
          }
        } else if (result.status === 'error') {
          errorPulse();
          showToast({
            type: 'error',
            message: result.reason ?? `Unable to connect ${target.displayName}`
          });
        }
      } catch (error) {
        errorPulse();
        showToast({
          type: 'error',
          message:
            error instanceof Error
              ? error.message
              : `Unable to start ${target.displayName} connection`
        });
      } finally {
        setBusyOptionKey(null);
        setConnectAppBusy(false);
      }
    };

    if (hasMultipleOptions) {
      const categoryLabel =
        data.searchQuery === 'payment'
          ? 'Choose Payment App'
          : data.searchQuery === 'calling'
            ? 'Choose Calling App'
            : data.searchQuery === 'email'
              ? 'Choose Email App'
              : data.searchQuery === 'crm'
                ? 'Choose CRM App'
                : 'Choose App to Connect';

      return (
        <View
          style={cardSurfaceStyle}
          className="mt-2 gap-3 rounded-2xl border p-3.5"
        >
          <View className="flex-row items-center justify-between gap-2">
            <View className="flex-1 flex-row items-center gap-2">
              <View
                style={{ backgroundColor: softBlueBg }}
                className="h-8 w-8 items-center justify-center rounded-lg"
              >
                <Plug size={16} strokeWidth={2} color={isDark ? '#60A5FA' : DESIGN_TOKENS.primary} />
              </View>
              <Text
                numberOfLines={1}
                style={{ fontSize: 13.5, fontWeight: '700', color: colors.textPrimary }}
                className="flex-1"
              >
                {categoryLabel}
              </Text>
            </View>
            <View
              style={{ backgroundColor: softBlueBg }}
              className="rounded-full px-2.5 py-0.5"
            >
              <Text
                style={{
                  fontSize: 11,
                  fontWeight: '700',
                  color: isDark ? '#93C5FD' : '#1D4ED8'
                }}
              >
                {alternatives.length} Options
              </Text>
            </View>
          </View>

          <Text style={{ fontSize: 12, lineHeight: 17, color: colors.textSecondary }}>
            Pick whichever platform you prefer below, or filter all matching apps in Apps.
          </Text>

          <View className="gap-2">
            {alternatives.map((opt) => {
              const isConnected = Boolean(opt.connected || connectedOptionKeys[opt.appKey]);
              const isBusy = busyOptionKey === opt.appKey;
              return (
                <View
                  key={opt.appKey}
                  style={nestedBoxStyle}
                  className="flex-row items-center gap-2.5 rounded-xl border px-3 py-2.5"
                >
                  <View className="flex-1 gap-0.5">
                    <View className="flex-row items-center gap-1.5">
                      <Text
                        numberOfLines={1}
                        style={{ fontSize: 13, fontWeight: '700', color: colors.textPrimary }}
                      >
                        {opt.displayName}
                      </Text>
                      <Text
                        style={{
                          fontSize: 10,
                          fontWeight: '600',
                          color: colors.textMuted
                        }}
                      >
                        • {opt.authType === 'OAUTH2' ? '1-Tap OAuth' : 'API Key'}
                      </Text>
                    </View>
                    <Text
                      numberOfLines={1}
                      style={{ fontSize: 11.5, color: colors.textSecondary }}
                    >
                      {opt.description}
                    </Text>
                  </View>

                  {isConnected ? (
                    <View
                      style={{ backgroundColor: softGreenBg }}
                      className="flex-row items-center gap-1 rounded-lg px-2.5 py-1.5"
                    >
                      <CheckCircle2 size={13} strokeWidth={2.2} color={softGreenText} />
                      <Text
                        style={{
                          fontSize: 11.5,
                          fontWeight: '700',
                          color: softGreenText
                        }}
                      >
                        Connected
                      </Text>
                    </View>
                  ) : (
                    <Pressable
                      onPress={() => void handleQuickConnectOption(opt)}
                      disabled={connectAppBusy}
                      className="min-h-[34px] flex-row items-center justify-center gap-1 rounded-lg bg-[#2563EB] px-3"
                      accessibilityRole="button"
                    >
                      {isBusy ? (
                        <ActivityIndicator size="small" color="#FFFFFF" />
                      ) : (
                        <>
                          <ArrowUpRight size={13} strokeWidth={2} color="#FFFFFF" />
                          <Text style={{ fontSize: 12, fontWeight: '600' }} className="text-white">
                            {opt.authType === 'OAUTH2' ? 'Connect' : 'Add Key'}
                          </Text>
                        </>
                      )}
                    </Pressable>
                  )}
                </View>
              );
            })}
          </View>

          <Pressable
            onPress={() => {
              lightTap();
              if (onOpenApps) {
                onOpenApps(data.appKey, false, filterTerm);
              } else {
                onOpenConnections();
              }
            }}
            style={nestedBoxStyle}
            className="min-h-[40px] flex-row items-center justify-center gap-1.5 rounded-xl border px-3.5"
            accessibilityRole="button"
          >
            <Compass size={14} strokeWidth={2} color={colors.textPrimary} />
            <Text style={{ fontSize: 12.5, fontWeight: '600', color: colors.textPrimary }}>
              Filter All "{data.searchQuery ?? data.displayName}" in Apps
            </Text>
          </Pressable>
        </View>
      );
    }

    const handleQuickConnect = (): Promise<void> =>
      handleQuickConnectOption({
        appKey: data.appKey,
        displayName: data.displayName,
        authType: data.authType
      });

    return (
      <View
        style={cardSurfaceStyle}
        className="mt-2 gap-3 rounded-2xl border p-3.5"
      >
        <View className="flex-row items-center justify-between gap-2">
          <View className="flex-1 flex-row items-center gap-2">
            <View
              style={{ backgroundColor: softBlueBg }}
              className="h-8 w-8 items-center justify-center rounded-lg"
            >
              <Plug size={16} strokeWidth={2} color={isDark ? '#60A5FA' : DESIGN_TOKENS.primary} />
            </View>
            <Text
              numberOfLines={1}
              style={{ fontSize: 13.5, fontWeight: '700', color: colors.textPrimary }}
              className="flex-1"
            >
              Connect {data.displayName}
            </Text>
          </View>
          <View
            style={{ backgroundColor: connectAppConnected ? softGreenBg : softAmberBg }}
            className="rounded-full px-2.5 py-0.5"
          >
            <Text
              style={{
                fontSize: 11,
                fontWeight: '700',
                color: connectAppConnected ? softGreenText : softAmberText
              }}
            >
              {connectAppConnected ? 'Connected' : 'Setup Needed'}
            </Text>
          </View>
        </View>

        <Text style={{ fontSize: 12.5, lineHeight: 18, color: colors.textSecondary }}>
          {data.description}
        </Text>

        {!connectAppConnected ? (
          <View className="flex-row gap-2">
            <Pressable
              onPress={() => void handleQuickConnect()}
              disabled={connectAppBusy}
              className="min-h-[42px] flex-1 flex-row items-center justify-center gap-1.5 rounded-xl bg-[#2563EB] px-3"
              accessibilityRole="button"
            >
              {connectAppBusy ? (
                <ActivityIndicator size="small" color="#FFFFFF" />
              ) : (
                <>
                  <ArrowUpRight size={14} strokeWidth={2} color="#FFFFFF" />
                  <Text style={{ fontSize: 12.5, fontWeight: '600' }} className="text-white">
                    {data.authType === 'OAUTH2'
                      ? `Connect ${data.displayName}`
                      : `Add ${data.displayName} Key`}
                  </Text>
                </>
              )}
            </Pressable>

            <Pressable
              onPress={() => {
                lightTap();
                if (onOpenApps) {
                  onOpenApps(data.appKey, false, filterTerm);
                } else {
                  onOpenConnections();
                }
              }}
              style={nestedBoxStyle}
              className="min-h-[42px] items-center justify-center rounded-xl border px-3.5"
              accessibilityRole="button"
            >
              <Text style={{ fontSize: 12.5, fontWeight: '600', color: colors.textPrimary }}>
                Apps
              </Text>
            </Pressable>
          </View>
        ) : data.requestedGoal && onRunPrompt ? (
          <Pressable
            onPress={() => {
              lightTap();
              onRunPrompt(data.requestedGoal!);
            }}
            className="min-h-[40px] flex-row items-center justify-center gap-1.5 rounded-xl bg-[#16A34A] px-3"
            accessibilityRole="button"
          >
            <CheckCircle2 size={15} strokeWidth={2.2} color="#FFFFFF" />
            <Text style={{ fontSize: 12.5, fontWeight: '700' }} className="text-white">
              Continue Setup
            </Text>
          </Pressable>
        ) : null}
      </View>
    );
  }

  if (data.skill === 'guidedQuestions') {
    return (
      <GuidedQuestionsCard
        workflowKey={data.workflowKey}
        title={data.title}
        subtitle={data.subtitle}
        submitLabel={data.submitLabel}
        questions={data.questions}
        autoOpen={autoOpenGuided}
        initiallySubmitted={guidedInitiallySubmitted}
        openNonce={guidedOpenNonce}
        onSubmitAnswers={onRunPrompt}
      />
    );
  }

  if (data.skill === 'generativeUi') {
    return <GenerativeUiCard data={data.data} onRunPrompt={onRunPrompt} />;
  }

  if (data.skill === 'taskMenu') {
    return (
      <TaskMenuCard
        tasks={data.tasks}
        footerHint={data.footerHint}
        onSelectTask={onRunPrompt}
      />
    );
  }

  if (data.skill === 'actionIdeas') {
    return (
      <View className="mt-1 gap-2.5">
        <View className="flex-row items-center gap-1.5 px-0.5">
          <Sparkles size={15} strokeWidth={2.2} color={isDark ? '#60A5FA' : DESIGN_TOKENS.primary} />
          <Text style={{ fontSize: 13.5, fontWeight: '700', color: colors.textPrimary }}>
            Quick Growth Actions
          </Text>
        </View>

        {data.ideas.map((idea, idx) => {
          const isMessaging = /whatsapp|reminder|message|sms/i.test(
            `${idea.title} ${idea.appRequired ?? ''}`
          );
          const isAds = /ad|meta|instagram|facebook|boost|promo/i.test(
            `${idea.title} ${idea.appRequired ?? ''}`
          );
          const badgeBg = isMessaging ? softGreenBg : isAds ? softBlueBg : softAmberBg;

          return (
            <View
              key={`${idea.title}-${idx}`}
              style={cardSurfaceStyle}
              className="flex-row items-center gap-3 rounded-2xl border p-3.5"
            >
              <View
                style={{ backgroundColor: badgeBg }}
                className="h-11 w-11 items-center justify-center rounded-xl"
              >
                {isMessaging ? (
                  <MessageSquare size={20} strokeWidth={2} color="#16A34A" />
                ) : isAds ? (
                  <Megaphone size={20} strokeWidth={2} color="#2563EB" />
                ) : (
                  <Sparkles size={20} strokeWidth={2} color="#D97706" />
                )}
              </View>

              <View className="flex-1 gap-0.5">
                <Text
                  numberOfLines={1}
                  style={{ fontSize: 14, fontWeight: '700', color: colors.textPrimary }}
                >
                  {idea.title}
                </Text>
                <Text
                  numberOfLines={1}
                  style={{ fontSize: 12.2, color: colors.textMuted }}
                >
                  {idea.impact}
                </Text>
              </View>

              {onRunPrompt ? (
                <Pressable
                  onPress={() => {
                    lightTap();
                    onRunPrompt(idea.promptToExecute);
                  }}
                  style={{ backgroundColor: softBlueBg }}
                  className="min-h-[36px] flex-row items-center justify-center rounded-full px-3.5"
                  accessibilityRole="button"
                >
                  <Text
                    style={{
                      fontSize: 12.5,
                      fontWeight: '700',
                      color: isDark ? '#60A5FA' : '#2563EB'
                    }}
                  >
                    Run →
                  </Text>
                </Pressable>
              ) : null}
            </View>
          );
        })}
      </View>
    );
  }

  if (data.skill === 'actionPreview') {
    return (
      <ActionPreviewCard
        pendingActionId={data.pendingActionId}
        initiallyExecuted={Boolean(data.executed)}
        appKey={data.appKey}
        displayName={data.displayName}
        logoUrl={data.logoUrl}
        actionKey={data.actionKey}
        actionName={data.actionName}
        summaryTitle={data.summaryTitle}
        inputs={data.inputs}
        initialResult={data.result}
        onEditPrompt={onRunPrompt}
        onMutationComplete={onMutationComplete}
        onExecuted={onActionExecuted}
      />
    );
  }

  if (data.skill === 'socialPostPreview') {
    const caption =
      typeof data.payload['message'] === 'string'
        ? data.payload['message']
        : typeof data.payload['caption'] === 'string'
          ? data.payload['caption']
          : typeof data.payload['text'] === 'string'
            ? data.payload['text']
            : JSON.stringify(data.payload);

    const handleApproveSocialPost = async (): Promise<void> => {
      if (!data.pendingActionId || socialPostBusy || socialPostApproved) {
        return;
      }
      lightTap();
      setSocialPostBusy(true);
      try {
        await jeenuService.approveAction({
          pendingActionId: data.pendingActionId,
          decision: 'APPROVE'
        });
        setSocialPostApproved(true);
        successPulse();
        onMutationComplete?.();
        showToast({
          type: 'success',
          message: `${data.displayName} published successfully`
        });
      } catch (error) {
        errorPulse();
        showToast({
          type: 'error',
          message:
            error instanceof Error ? error.message : 'Failed to publish post'
        });
      } finally {
        setSocialPostBusy(false);
      }
    };

    const businessLabel = activeTenant?.businessName?.trim() || 'Your Shop';
    return (
      <View
        style={cardSurfaceStyle}
        className="mt-1 gap-3 rounded-2xl border p-4"
      >
        <View className="flex-row items-center justify-between gap-2">
          <Text style={{ fontSize: 15, fontWeight: '700', color: colors.textPrimary }}>
            {data.displayName} Preview
          </Text>
          <View
            style={{ backgroundColor: socialPostApproved ? softGreenBg : softAmberBg }}
            className="flex-row items-center gap-1.5 rounded-full px-2.5 py-1"
          >
            <View
              className={`h-1.5 w-1.5 rounded-full ${socialPostApproved ? 'bg-[#16A34A]' : 'bg-[#D97706]'
                }`}
            />
            <Text
              style={{
                fontSize: 11.5,
                fontWeight: '700',
                color: socialPostApproved ? softGreenText : softAmberText
              }}
            >
              {socialPostApproved ? 'Live' : 'Approval Needed'}
            </Text>
          </View>
        </View>

        <View style={nestedBoxStyle} className="gap-2 rounded-xl border p-3">
          <View className="flex-row items-center gap-2">
            <View className="h-7 w-7 items-center justify-center rounded-full bg-[#2563EB]">
              <Text style={{ fontSize: 11, fontWeight: '700' }} className="text-white">
                {getShopInitials(businessLabel)}
              </Text>
            </View>
            <Text style={{ fontSize: 12.5, fontWeight: '600', color: colors.textSecondary }}>
              {businessLabel} • {data.actionName}
            </Text>
          </View>
          <Text style={{ fontSize: 13.5, lineHeight: 19, color: colors.textPrimary }}>
            {caption}
          </Text>
        </View>

        {!socialPostApproved ? (
          <View className="flex-row gap-2.5">
            {onRunPrompt ? (
              <Pressable
                onPress={() => {
                  lightTap();
                  onRunPrompt(`Edit this ${data.displayName} post draft`);
                }}
                style={nestedBoxStyle}
                className="min-h-[42px] items-center justify-center rounded-xl border px-4"
                accessibilityRole="button"
              >
                <Text style={{ fontSize: 13.5, fontWeight: '600', color: colors.textPrimary }}>
                  Edit
                </Text>
              </Pressable>
            ) : null}

            <Pressable
              onPress={() => void handleApproveSocialPost()}
              disabled={socialPostBusy || !data.pendingActionId}
              className="min-h-[42px] flex-1 flex-row items-center justify-center gap-1.5 rounded-xl bg-[#2563EB] px-4"
              accessibilityRole="button"
            >
              {socialPostBusy ? (
                <ActivityIndicator size="small" color="#FFFFFF" />
              ) : (
                <>
                  <CheckCircle2 size={16} strokeWidth={2.2} color="#FFFFFF" />
                  <Text style={{ fontSize: 13.5, fontWeight: '700' }} className="text-white">
                    Approve &amp; Launch
                  </Text>
                </>
              )}
            </Pressable>
          </View>
        ) : null}
      </View>
    );
  }

  if (data.skill === 'metaAdCampaign') {
    const { result, pendingActionId } = data;
    const isLive = metaAdStatus === 'ACTIVE';
    const businessLabel = activeTenant?.businessName?.trim() || 'Your Business';
    const initials = getShopInitials(businessLabel);

    const handleToggleCampaignStatus = async (): Promise<void> => {
      if (metaAdBusy) {
        return;
      }
      lightTap();
      setMetaAdBusy(true);
      try {
        if (!isLive && pendingActionId) {
          await jeenuService.approveAction({
            pendingActionId,
            decision: 'APPROVE'
          });
          setMetaAdStatus('ACTIVE');
          successPulse();
          onMutationComplete?.();
          showToast({
            type: 'success',
            message: 'Meta Ad campaign approved and launched LIVE!'
          });
          return;
        }

        if (!result.campaignId) {
          return;
        }
        const nextStatus: 'ACTIVE' | 'PAUSED' = isLive ? 'PAUSED' : 'ACTIVE';
        const updated = await tenantService.updateMetaCampaignStatus(
          result.campaignId,
          nextStatus
        );
        setMetaAdStatus(updated.status);
        successPulse();
        onMutationComplete?.();
        showToast({
          type: 'success',
          message:
            updated.status === 'ACTIVE'
              ? 'Meta Ad campaign is now LIVE!'
              : 'Meta Ad campaign paused'
        });
      } catch (error) {
        errorPulse();
        showToast({
          type: 'error',
          message:
            error instanceof Error ? error.message : 'Failed to update campaign status'
        });
      } finally {
        setMetaAdBusy(false);
      }
    };

    return (
      <View
        style={cardSurfaceStyle}
        className="mt-1 gap-3.5 rounded-2xl border p-4"
      >
        <View className="flex-row items-center justify-between gap-2">
          <Text
            numberOfLines={1}
            style={{ fontSize: 15.5, fontWeight: '700', color: colors.textPrimary }}
            className="flex-1"
          >
            Meta Ad Preview
          </Text>
          <View
            style={{ backgroundColor: isLive ? softGreenBg : softAmberBg }}
            className="flex-row items-center gap-1.5 rounded-full px-2.5 py-1"
          >
            <View
              className={`h-1.5 w-1.5 rounded-full ${isLive ? 'bg-[#16A34A]' : 'bg-[#D97706]'
                }`}
            />
            <Text
              style={{
                fontSize: 11.5,
                fontWeight: '700',
                color: isLive ? softGreenText : softAmberText
              }}
            >
              {isLive ? 'Live' : 'Approval Needed'}
            </Text>
          </View>
        </View>

        <View style={nestedBoxStyle} className="gap-2 rounded-xl border p-3">
          <View className="flex-row items-center gap-2">
            <View className="h-7 w-7 items-center justify-center rounded-full bg-[#2563EB]">
              <Text style={{ fontSize: 11, fontWeight: '700' }} className="text-white">
                {initials}
              </Text>
            </View>
            <Text
              numberOfLines={1}
              style={{ fontSize: 12.5, fontWeight: '600', color: colors.textSecondary }}
              className="flex-1"
            >
              {businessLabel} • Sponsored
            </Text>
          </View>

          <Text style={{ fontSize: 14, fontWeight: '700', lineHeight: 19, color: colors.textPrimary }}>
            {result.draft.headline}
          </Text>

          {result.draft.primaryText ? (
            <Text numberOfLines={2} style={{ fontSize: 12.5, lineHeight: 17, color: colors.textSecondary }}>
              {result.draft.primaryText}
            </Text>
          ) : null}

          <Text
            style={{
              fontSize: 12,
              fontWeight: '500',
              fontVariant: ['tabular-nums'],
              color: colors.textMuted
            }}
          >
            {result.draft.city} • ₹{result.draft.dailyBudgetInr}/day • {result.draft.targetAudience}
          </Text>

          {(result.draft.startDate || result.draft.mediaType || result.draft.callToActionType) ? (
            <View className="mt-1 flex-row flex-wrap items-center gap-1.5">
              {result.draft.callToActionType ? (
                <View
                  style={{ backgroundColor: softBlueBg }}
                  className="rounded-md px-2 py-0.5"
                >
                  <Text style={{ fontSize: 11, fontWeight: '700', color: isDark ? '#93C5FD' : '#1D4ED8' }}>
                    CTA:{' '}
                    {result.draft.callToActionType === 'CALL_NOW'
                      ? `Call Now${result.draft.ctaPhoneNumber ? ` (${result.draft.ctaPhoneNumber})` : ''}`
                      : result.draft.callToActionType === 'WHATSAPP_MESSAGE'
                        ? 'WhatsApp Chat'
                        : result.draft.callToActionType === 'SIGN_UP'
                          ? 'Lead Form'
                          : 'Learn More'}
                  </Text>
                </View>
              ) : null}

              {result.draft.startDate ? (
                <View
                  style={{ backgroundColor: isDark ? '#18181B' : '#F1F5F9' }}
                  className="rounded-md px-2 py-0.5"
                >
                  <Text style={{ fontSize: 11, fontWeight: '600', color: colors.textSecondary }}>
                    Starts: {result.draft.startDate}
                    {result.draft.endDate ? ` · ${result.draft.endDate}` : ''}
                  </Text>
                </View>
              ) : null}

              {result.draft.mediaType && result.draft.mediaType !== 'NONE' ? (
                <View
                  style={{ backgroundColor: softGreenBg }}
                  className="rounded-md px-2 py-0.5"
                >
                  <Text style={{ fontSize: 11, fontWeight: '700', color: softGreenText }}>
                    {result.draft.mediaType}: {result.draft.mediaLabel ?? 'Attached'}
                  </Text>
                </View>
              ) : null}
            </View>
          ) : null}
        </View>

        {result.note ? (
          <Text style={{ fontSize: 12, lineHeight: 16, color: colors.textMuted }}>
            {result.note}
          </Text>
        ) : null}

        {result.mode === 'NEEDS_CONNECTION' ? (
          <Pressable
            onPress={() => {
              lightTap();
              onOpenConnections();
            }}
            className="min-h-[44px] flex-row items-center justify-center gap-1.5 rounded-xl bg-[#2563EB] px-4"
            accessibilityRole="button"
          >
            <ArrowUpRight size={15} strokeWidth={2.2} color="#FFFFFF" />
            <Text style={{ fontSize: 13.5, fontWeight: '700' }} className="text-white">
              Connect Meta Ads
            </Text>
          </Pressable>
        ) : (
          <View className="flex-row gap-2.5">
            {onRunPrompt && !isLive ? (
              <Pressable
                onPress={() => {
                  lightTap();
                  onRunPrompt(
                    `Edit Meta Ad "${result.draft.campaignName}": adjust budget or target area`
                  );
                }}
                style={nestedBoxStyle}
                className="min-h-[44px] items-center justify-center rounded-xl border px-5"
                accessibilityRole="button"
              >
                <Text style={{ fontSize: 13.5, fontWeight: '700', color: colors.textPrimary }}>
                  Edit
                </Text>
              </Pressable>
            ) : null}

            {result.campaignId || pendingActionId ? (
              <Pressable
                onPress={() => void handleToggleCampaignStatus()}
                disabled={metaAdBusy}
                className={`min-h-[44px] flex-1 flex-row items-center justify-center gap-1.5 rounded-xl px-4 ${isLive ? 'bg-[#D97706]' : 'bg-[#2563EB]'
                  }`}
                accessibilityRole="button"
              >
                {metaAdBusy ? (
                  <ActivityIndicator size="small" color="#FFFFFF" />
                ) : (
                  <>
                    <CheckCircle2 size={16} strokeWidth={2.2} color="#FFFFFF" />
                    <Text style={{ fontSize: 13.5, fontWeight: '700' }} className="text-white">
                      {isLive ? 'Pause Campaign' : 'Approve & Launch'}
                    </Text>
                  </>
                )}
              </Pressable>
            ) : result.adsManagerUrl ? (
              <Pressable
                onPress={() => {
                  lightTap();
                  void Linking.openURL(result.adsManagerUrl!);
                }}
                className="min-h-[44px] flex-1 flex-row items-center justify-center gap-1.5 rounded-xl bg-[#2563EB] px-4"
                accessibilityRole="button"
              >
                <Text style={{ fontSize: 13.5, fontWeight: '700' }} className="text-white">
                  Open Meta Ads Manager
                </Text>
                <ArrowUpRight size={14} strokeWidth={2.2} color="#FFFFFF" />
              </Pressable>
            ) : null}
          </View>
        )}
      </View>
    );
  }

  if (data.skill === 'dailyBrief') {
    return (
      <View style={cardSurfaceStyle} className="mt-2 gap-3 rounded-2xl border p-3.5">
        <View className="flex-row items-center justify-between">
          <View className="flex-row items-center gap-1.5">
            <Sparkles size={15} strokeWidth={2} color="#2563EB" />
            <Text style={{ fontSize: 13.5, fontWeight: '700', color: colors.textPrimary }}>
              Today&apos;s Business Brief
            </Text>
          </View>
          <Text style={{ fontSize: 11, fontWeight: '600' }} className="text-[#16A34A]">
            Live
          </Text>
        </View>

        <View className="flex-row flex-wrap gap-2">
          <View style={nestedBoxStyle} className="min-w-[47%] flex-1 rounded-xl border p-2.5">
            <Text style={{ fontSize: 11, fontWeight: '500', color: colors.textMuted }}>
              Leads Today
            </Text>
            <Text
              style={{
                fontSize: 18,
                fontWeight: '700',
                fontVariant: ['tabular-nums'],
                color: colors.textPrimary
              }}
              className="mt-0.5"
            >
              {data.leadsTodayCount}
            </Text>
            <Text style={{ fontSize: 11, color: colors.textSecondary }}>
              {data.summary?.hotLeads ?? 0} hot leads
            </Text>
          </View>

          <View style={nestedBoxStyle} className="min-w-[47%] flex-1 rounded-xl border p-2.5">
            <Text style={{ fontSize: 11, fontWeight: '500', color: colors.textMuted }}>
              Collected Today
            </Text>
            <Text
              numberOfLines={1}
              style={{ fontSize: 16, fontWeight: '700', fontVariant: ['tabular-nums'] }}
              className="mt-0.5 text-[#16A34A]"
            >
              {formatPaiseToInr(data.collectedTodayPaise)}
            </Text>
            <Text style={{ fontSize: 11, color: colors.textSecondary }}>
              Billed {formatPaiseToInr(data.billedTodayPaise)}
            </Text>
          </View>

          <View style={nestedBoxStyle} className="min-w-[47%] flex-1 rounded-xl border p-2.5">
            <Text style={{ fontSize: 11, fontWeight: '500', color: colors.textMuted }}>
              Overdue Dues
            </Text>
            <Text
              numberOfLines={1}
              style={{ fontSize: 16, fontWeight: '700', fontVariant: ['tabular-nums'] }}
              className="mt-0.5 text-[#D97706]"
            >
              {formatPaiseToInr(data.overdueTotalPaise)}
            </Text>
            <Text style={{ fontSize: 11, color: colors.textSecondary }}>
              {data.overdueCount} invoices
            </Text>
          </View>

          <View style={nestedBoxStyle} className="min-w-[47%] flex-1 rounded-xl border p-2.5">
            <Text style={{ fontSize: 11, fontWeight: '500', color: colors.textMuted }}>
              Unread Chats
            </Text>
            <Text
              style={{
                fontSize: 18,
                fontWeight: '700',
                fontVariant: ['tabular-nums'],
                color: isDark ? '#60A5FA' : '#2563EB'
              }}
              className="mt-0.5"
            >
              {data.summary?.unreadConversations ?? 0}
            </Text>
            <Text style={{ fontSize: 11, color: colors.textSecondary }}>
              WhatsApp inbox
            </Text>
          </View>
        </View>

        <View className="flex-row flex-wrap gap-1.5">
          <Pressable
            onPress={() => {
              lightTap();
              onTriggerSkill('hotLeads');
            }}
            style={nestedBoxStyle}
            className="rounded-xl border px-3 py-1.5"
            accessibilityRole="button"
          >
            <Text style={{ fontSize: 12, fontWeight: '600', color: colors.textPrimary }}>
              View Hot Leads
            </Text>
          </Pressable>
          <Pressable
            onPress={() => {
              lightTap();
              onTriggerSkill('overdueDues');
            }}
            style={nestedBoxStyle}
            className="rounded-xl border px-3 py-1.5"
            accessibilityRole="button"
          >
            <Text style={{ fontSize: 12, fontWeight: '600', color: colors.textPrimary }}>
              Check Overdue Dues
            </Text>
          </Pressable>
          {!data.metaConnected || !data.whatsappConnected || !data.upiConnected ? (
            <Pressable
              onPress={() => {
                lightTap();
                onOpenConnections();
              }}
              style={{ backgroundColor: softBlueBg, borderColor: softBlueBorder }}
              className="rounded-xl border px-3 py-1.5"
              accessibilityRole="button"
            >
              <Text
                style={{ fontSize: 12, fontWeight: '600', color: isDark ? '#60A5FA' : '#2563EB' }}
              >
                Connect Channels
              </Text>
            </Pressable>
          ) : null}
        </View>
      </View>
    );
  }

  if (data.skill === 'discoverLeads') {
    const handleDiscover = async (): Promise<void> => {
      const cat = category.trim();
      const targetCity = city.trim();
      if (cat.length < 2 || targetCity.length < 2) {
        errorPulse();
        showToast({ type: 'error', message: 'Enter both business category and city' });
        return;
      }
      lightTap();
      setDiscoverBusy(true);
      try {
        const result = await leadService.discoverLeads({
          category: cat,
          city: targetCity,
          limit: 25
        });
        successPulse();
        setDiscoverQueued(true);
        onMutationComplete?.();
        showToast({
          type: 'success',
          message: `Found ${result.discoveredCount} leads (${result.savedCount} new saved)`
        });
      } catch (error) {
        errorPulse();
        showToast({
          type: 'error',
          message: error instanceof Error ? error.message : 'Discovery failed'
        });
      } finally {
        setDiscoverBusy(false);
      }
    };

    return (
      <View style={cardSurfaceStyle} className="mt-2 gap-3 rounded-2xl border p-3.5">
        <View className="flex-row items-center justify-between">
          <View className="flex-row items-center gap-1.5">
            <Compass size={15} strokeWidth={2} color="#2563EB" />
            <Text style={{ fontSize: 13.5, fontWeight: '700', color: colors.textPrimary }}>
              Discover Local Leads
            </Text>
          </View>
          {discoverQueued ? (
            <View style={{ backgroundColor: softGreenBg }} className="rounded-full px-2 py-0.5">
              <Text style={{ fontSize: 11, fontWeight: '600', color: softGreenText }}>
                Queued
              </Text>
            </View>
          ) : null}
        </View>

        {!discoverQueued ? (
          <>
            <View className="flex-row flex-wrap gap-1.5">
              {PRESET_CATEGORIES.map((preset) => (
                <Pressable
                  key={preset}
                  onPress={() => {
                    lightTap();
                    setCategory(preset);
                  }}
                  style={
                    category === preset
                      ? { backgroundColor: softBlueBg, borderColor: '#2563EB' }
                      : nestedBoxStyle
                  }
                  className="rounded-full border px-2.5 py-1"
                >
                  <Text
                    style={{
                      fontSize: 11.5,
                      fontWeight: '600',
                      color:
                        category === preset
                          ? isDark
                            ? '#60A5FA'
                            : '#2563EB'
                          : colors.textSecondary
                    }}
                  >
                    {preset}
                  </Text>
                </Pressable>
              ))}
            </View>

            <View className="gap-2">
              <TextInput
                value={category}
                onChangeText={setCategory}
                placeholder="Business category (e.g. Textiles)"
                placeholderTextColor={colors.textMuted}
                style={[nestedBoxStyle, { fontSize: 13, color: colors.textPrimary }]}
                className="min-h-[40px] rounded-xl border px-3"
              />
              <TextInput
                value={city}
                onChangeText={setCity}
                placeholder="City (e.g. Madurai)"
                placeholderTextColor={colors.textMuted}
                style={[nestedBoxStyle, { fontSize: 13, color: colors.textPrimary }]}
                className="min-h-[40px] rounded-xl border px-3"
              />
            </View>

            <Pressable
              onPress={() => void handleDiscover()}
              disabled={discoverBusy}
              className="min-h-[42px] flex-row items-center justify-center gap-2 rounded-xl bg-[#2563EB] px-4"
              accessibilityRole="button"
            >
              {discoverBusy ? (
                <ActivityIndicator size="small" color="#FFFFFF" />
              ) : (
                <>
                  <Compass size={15} strokeWidth={2} color="#FFFFFF" />
                  <Text style={{ fontSize: 13, fontWeight: '600' }} className="text-white">
                    Find 25 Leads Now
                  </Text>
                </>
              )}
            </Pressable>
          </>
        ) : (
          <View className="gap-2.5">
            <Text style={{ fontSize: 12.5, lineHeight: 18, color: colors.textSecondary }}>
              Searching for {category || data.initialCategory} in {city || data.initialCity}. New leads will sync to your New Leads list shortly.
            </Text>
            <Pressable
              onPress={() => {
                lightTap();
                onOpenLeads();
              }}
              style={nestedBoxStyle}
              className="min-h-[38px] flex-row items-center justify-center gap-1 rounded-xl border px-3"
              accessibilityRole="button"
            >
              <Text style={{ fontSize: 12.5, fontWeight: '600', color: colors.textPrimary }}>
                Open New Leads
              </Text>
              <ArrowUpRight size={14} strokeWidth={2} color={colors.textPrimary} />
            </Pressable>
          </View>
        )}
      </View>
    );
  }

  if (data.skill === 'hotLeads') {
    const handleLaunchOutreach = async (): Promise<void> => {
      const ids = data.leads.map((l) => l.id);
      if (ids.length === 0 || outreachSent) {
        return;
      }
      lightTap();
      setOutreachBusy(true);
      try {
        const result = await leadService.launchOutreach(ids);
        successPulse();
        setOutreachSent(true);
        onMutationComplete?.();
        showToast({
          type: 'success',
          message: `Queued WhatsApp outreach for ${result.queuedCount} leads`
        });
      } catch (error) {
        errorPulse();
        showToast({
          type: 'error',
          message: error instanceof Error ? error.message : 'Outreach failed'
        });
      } finally {
        setOutreachBusy(false);
      }
    };

    return (
      <View style={cardSurfaceStyle} className="mt-2 gap-2.5 rounded-2xl border p-3.5">
        <View className="flex-row items-center justify-between">
          <View className="flex-row items-center gap-1.5">
            <Flame size={15} strokeWidth={2} color="#D97706" />
            <Text style={{ fontSize: 13.5, fontWeight: '700', color: colors.textPrimary }}>
              {data.filterLabel}
            </Text>
          </View>
          <Text
            style={{
              fontSize: 12,
              fontWeight: '600',
              fontVariant: ['tabular-nums'],
              color: colors.textMuted
            }}
          >
            {data.leads.length} shown
          </Text>
        </View>

        {data.leads.length === 0 ? (
          <View style={nestedBoxStyle} className="gap-2 rounded-xl border p-3">
            <Text style={{ fontSize: 12.5, color: colors.textSecondary }}>
              No matching leads yet. Run lead discovery or link Meta Ads to start pulling leads.
            </Text>
            <Pressable
              onPress={() => {
                lightTap();
                onTriggerSkill('discoverLeads');
              }}
              className="self-start rounded-lg bg-[#2563EB] px-3 py-1.5"
              accessibilityRole="button"
            >
              <Text style={{ fontSize: 12, fontWeight: '600' }} className="text-white">
                Discover Leads
              </Text>
            </Pressable>
          </View>
        ) : (
          <>
            {data.leads.map((lead) => (
              <Pressable
                key={lead.id}
                onPress={() => {
                  lightTap();
                  if (lead.conversation?.id) {
                    onOpenChat(lead);
                  } else {
                    onOpenLeadDetail(lead.id);
                  }
                }}
                style={nestedBoxStyle}
                className="flex-row items-center justify-between rounded-xl border px-3 py-2.5"
                accessibilityRole="button"
              >
                <View className="flex-1 pr-2">
                  <Text
                    numberOfLines={1}
                    style={{ fontSize: 13, fontWeight: '600', color: colors.textPrimary }}
                  >
                    {lead.contactName}
                  </Text>
                  <Text numberOfLines={1} style={{ fontSize: 11.5, color: colors.textMuted }}>
                    {[lead.companyName, lead.city].filter(Boolean).join(' · ') ||
                      lead.source.label}
                  </Text>
                </View>

                <View className="flex-row items-center gap-2">
                  <View
                    style={{
                      backgroundColor:
                        lead.status === 'HOT'
                          ? softAmberBg
                          : lead.status === 'CONVERTED'
                            ? softGreenBg
                            : softBlueBg
                    }}
                    className="rounded-full px-2 py-0.5"
                  >
                    <Text
                      style={{
                        fontSize: 10.5,
                        fontWeight: '700',
                        color:
                          lead.status === 'HOT'
                            ? softAmberText
                            : lead.status === 'CONVERTED'
                              ? softGreenText
                              : isDark
                                ? '#60A5FA'
                                : '#2563EB'
                      }}
                    >
                      {lead.status}
                    </Text>
                  </View>
                  <ArrowUpRight size={14} strokeWidth={2} color={colors.textMuted} />
                </View>
              </Pressable>
            ))}

            <View className="flex-row gap-2 pt-0.5">
              <Pressable
                onPress={() => void handleLaunchOutreach()}
                disabled={outreachBusy || outreachSent}
                className={`min-h-[38px] flex-1 flex-row items-center justify-center gap-1.5 rounded-xl px-3 ${outreachSent ? 'bg-[#16A34A]' : 'bg-[#2563EB]'
                  }`}
                accessibilityRole="button"
              >
                {outreachBusy ? (
                  <ActivityIndicator size="small" color="#FFFFFF" />
                ) : outreachSent ? (
                  <>
                    <CheckCircle2 size={14} strokeWidth={2} color="#FFFFFF" />
                    <Text style={{ fontSize: 12, fontWeight: '600' }} className="text-white">
                      Outreach Queued
                    </Text>
                  </>
                ) : (
                  <>
                    <Send size={13} strokeWidth={2} color="#FFFFFF" />
                    <Text style={{ fontSize: 12, fontWeight: '600' }} className="text-white">
                      Launch AI Outreach
                    </Text>
                  </>
                )}
              </Pressable>

              <Pressable
                onPress={() => {
                  lightTap();
                  onOpenLeads();
                }}
                style={nestedBoxStyle}
                className="min-h-[38px] flex-row items-center justify-center rounded-xl border px-3"
                accessibilityRole="button"
              >
                <Users size={14} strokeWidth={2} color={colors.textPrimary} />
              </Pressable>
            </View>
          </>
        )}
      </View>
    );
  }

  if (data.skill === 'draftInvoice') {
    const draft = data.draft;
    const customerName =
      draft.matchedLead?.contactName ?? draft.customer.contactName ?? 'Customer';
    const hasMatchedLead = Boolean(draft.matchedLeadId);

    const handleCreateInvoice = async (sendImmediately: boolean): Promise<void> => {
      if (invoiceBusy || createdInvoice) {
        return;
      }
      const normalizedPhone = normalizeIndianPhone(customerPhoneInput);
      if (!hasMatchedLead && !normalizedPhone) {
        errorPulse();
        showToast({
          type: 'error',
          message: 'Enter a valid 10-digit customer WhatsApp number'
        });
        return;
      }

      lightTap();
      setInvoiceBusy(true);
      try {
        const dueDate = /^\d{4}-\d{2}-\d{2}$/.test(draft.dueDate)
          ? draft.dueDate
          : formatIsoDateInput(new Date(Date.now() + 7 * 86400000));

        const res = await billingService.createInvoice({
          ...(draft.matchedLeadId
            ? { leadId: draft.matchedLeadId }
            : {
              customer: {
                contactName: customerName,
                contactPhone: normalizedPhone ?? ''
              }
            }),
          dueDate,
          items: draft.items.map((item) => ({
            itemName: item.itemName,
            quantity: item.quantity,
            unitPricePaise: item.unitPricePaise,
            taxRateBps: item.taxRateBps
          })),
          sourceType: 'VOICE_AI',
          rawVoiceTranscript: draft.rawVoiceTranscript,
          sendImmediately
        });

        successPulse();
        setCreatedInvoice(res.invoice);
        onMutationComplete?.();
        showToast({
          type: 'success',
          message: sendImmediately
            ? `Invoice ${res.invoice.invoiceNumber} sent via WhatsApp`
            : `Draft ${res.invoice.invoiceNumber} saved`
        });
      } catch (error) {
        errorPulse();
        showToast({
          type: 'error',
          message: error instanceof Error ? error.message : 'Unable to create invoice'
        });
      } finally {
        setInvoiceBusy(false);
      }
    };

    return (
      <View style={cardSurfaceStyle} className="mt-2 gap-3 rounded-2xl border p-3.5">
        <View className="flex-row items-center justify-between">
          <View className="flex-row items-center gap-1.5">
            <FileText size={15} strokeWidth={2} color="#2563EB" />
            <Text style={{ fontSize: 13.5, fontWeight: '700', color: colors.textPrimary }}>
              {createdInvoice
                ? `Invoice ${createdInvoice.invoiceNumber}`
                : 'Invoice Draft Ready'}
            </Text>
          </View>
          <Text
            style={{ fontSize: 14, fontWeight: '700', fontVariant: ['tabular-nums'] }}
            className="text-[#16A34A]"
          >
            {formatPaiseToInr(draft.totalPaise)}
          </Text>
        </View>

        <View style={nestedBoxStyle} className="rounded-xl border p-2.5">
          <Text style={{ fontSize: 12.5, fontWeight: '600', color: colors.textPrimary }}>
            {customerName}
          </Text>
          <Text style={{ fontSize: 11.5, color: colors.textMuted }}>
            Due {formatShortDate(draft.dueDate) || draft.dueDate}
          </Text>
        </View>

        <View className="gap-1.5">
          {draft.items.map((item, idx) => (
            <View
              key={`${item.itemName}-${idx}`}
              style={{ borderBottomColor: colors.border }}
              className="flex-row items-center justify-between border-b pb-1.5"
            >
              <View className="flex-1 pr-2">
                <Text style={{ fontSize: 12.5, fontWeight: '500', color: colors.textPrimary }}>
                  {item.itemName}
                </Text>
                <Text
                  style={{
                    fontSize: 11,
                    fontVariant: ['tabular-nums'],
                    color: colors.textMuted
                  }}
                >
                  Qty {item.quantity} × {formatPaiseToInr(item.unitPricePaise)}
                </Text>
              </View>
              <Text
                style={{
                  fontSize: 12.5,
                  fontWeight: '600',
                  fontVariant: ['tabular-nums'],
                  color: colors.textPrimary
                }}
              >
                {formatPaiseToInr(item.lineTotalPaise)}
              </Text>
            </View>
          ))}
        </View>

        <View className="flex-row items-center justify-between">
          <Text style={{ fontSize: 11.5, color: colors.textMuted }}>
            GST {formatPaiseToInr(draft.taxPaise)} · Subtotal{' '}
            {formatPaiseToInr(draft.subtotalPaise)}
          </Text>
        </View>

        {!createdInvoice ? (
          <>
            {!hasMatchedLead ? (
              <TextInput
                value={customerPhoneInput}
                onChangeText={setCustomerPhoneInput}
                placeholder="Customer 10-digit mobile for WhatsApp"
                placeholderTextColor={colors.textMuted}
                keyboardType="phone-pad"
                style={[nestedBoxStyle, { fontSize: 13, color: colors.textPrimary }]}
                className="min-h-[40px] rounded-xl border px-3"
              />
            ) : null}

            <View className="flex-row gap-2">
              <Pressable
                onPress={() => void handleCreateInvoice(false)}
                disabled={invoiceBusy}
                style={nestedBoxStyle}
                className="min-h-[38px] flex-1 items-center justify-center rounded-xl border px-3"
                accessibilityRole="button"
              >
                <Text style={{ fontSize: 12, fontWeight: '600', color: colors.textPrimary }}>
                  Save Draft
                </Text>
              </Pressable>

              <Pressable
                onPress={() => void handleCreateInvoice(true)}
                disabled={invoiceBusy}
                className="min-h-[38px] flex-[1.5] flex-row items-center justify-center gap-1.5 rounded-xl bg-[#2563EB] px-3"
                accessibilityRole="button"
              >
                {invoiceBusy ? (
                  <ActivityIndicator size="small" color="#FFFFFF" />
                ) : (
                  <>
                    <Send size={13} strokeWidth={2} color="#FFFFFF" />
                    <Text style={{ fontSize: 12, fontWeight: '600' }} className="text-white">
                      Confirm & Send
                    </Text>
                  </>
                )}
              </Pressable>
            </View>
          </>
        ) : (
          <Pressable
            onPress={() => {
              lightTap();
              onOpenInvoice(createdInvoice.id);
            }}
            style={{ backgroundColor: softGreenBg }}
            className="min-h-[38px] flex-row items-center justify-center gap-1.5 rounded-xl px-3"
            accessibilityRole="button"
          >
            <CheckCircle2 size={14} strokeWidth={2} color={softGreenText} />
            <Text style={{ fontSize: 12.5, fontWeight: '600', color: softGreenText }}>
              Open Invoice
            </Text>
          </Pressable>
        )}
      </View>
    );
  }

  const handleSendSingleUpi = async (dueId: string): Promise<void> => {
    if (sendingDueId || sentDueIds[dueId]) {
      return;
    }
    lightTap();
    setSendingDueId(dueId);
    try {
      await recoveryService.createAndSendPaymentLink(dueId);
      successPulse();
      setSentDueIds((prev) => ({ ...prev, [dueId]: true }));
      onMutationComplete?.();
      showToast({ type: 'success', message: 'UPI payment link sent on WhatsApp' });
    } catch (error) {
      errorPulse();
      showToast({
        type: 'error',
        message: error instanceof Error ? error.message : 'Unable to send UPI link'
      });
    } finally {
      setSendingDueId(null);
    }
  };

  if (data.skill === 'overdueDues') {
    return (
      <View style={cardSurfaceStyle} className="mt-2 gap-2.5 rounded-2xl border p-3.5">
        <View className="flex-row items-center justify-between">
          <View className="flex-row items-center gap-1.5">
            <IndianRupee size={15} strokeWidth={2} color="#D97706" />
            <Text style={{ fontSize: 13.5, fontWeight: '700', color: colors.textPrimary }}>
              Overdue Dues
            </Text>
          </View>
          <Text
            style={{ fontSize: 13, fontWeight: '700', fontVariant: ['tabular-nums'] }}
            className="text-[#D97706]"
          >
            {formatPaiseToInr(data.overdueTotalPaise)}
          </Text>
        </View>

        {data.dues.length === 0 ? (
          <Text style={{ fontSize: 12.5 }} className="text-[#16A34A]">
            Zero overdue invoices right now.
          </Text>
        ) : (
          data.dues.map((due) => {
            const sent = Boolean(sentDueIds[due.id]);
            const sending = sendingDueId === due.id;
            return (
              <View
                key={due.id}
                style={nestedBoxStyle}
                className="flex-row items-center justify-between rounded-xl border px-3 py-2.5"
              >
                <Pressable
                  onPress={() => onOpenInvoice(due.id)}
                  className="flex-1 pr-2"
                  accessibilityRole="button"
                >
                  <Text
                    numberOfLines={1}
                    style={{ fontSize: 13, fontWeight: '600', color: colors.textPrimary }}
                  >
                    {due.lead.contactName}
                  </Text>
                  <Text
                    style={{
                      fontSize: 11.5,
                      fontVariant: ['tabular-nums'],
                      color: colors.textMuted
                    }}
                  >
                    {due.invoiceNumber} · {formatPaiseToInr(due.totalPaise)}
                  </Text>
                </Pressable>

                <Pressable
                  onPress={() => void handleSendSingleUpi(due.id)}
                  disabled={sending || sent}
                  style={sent ? { backgroundColor: softGreenBg } : undefined}
                  className={`min-h-[32px] items-center justify-center rounded-lg px-2.5 ${sent ? '' : 'bg-[#2563EB]'
                    }`}
                  accessibilityRole="button"
                >
                  {sending ? (
                    <ActivityIndicator size="small" color="#FFFFFF" />
                  ) : (
                    <Text
                      style={{
                        fontSize: 11.5,
                        fontWeight: '600',
                        color: sent ? softGreenText : '#FFFFFF'
                      }}
                    >
                      {sent ? 'Sent' : 'Send UPI'}
                    </Text>
                  )}
                </Pressable>
              </View>
            );
          })
        )}

        <Pressable
          onPress={() => {
            lightTap();
            onOpenDues();
          }}
          style={nestedBoxStyle}
          className="min-h-[36px] flex-row items-center justify-center gap-1 rounded-xl border px-3"
          accessibilityRole="button"
        >
          <Text style={{ fontSize: 12, fontWeight: '600', color: colors.textPrimary }}>
            Open All Dues
          </Text>
          <ArrowUpRight size={14} strokeWidth={2} color={colors.textPrimary} />
        </Pressable>
      </View>
    );
  }

  const handleMarkPaidSingle = async (invoiceId: string): Promise<void> => {
    if (markingPaidId) {
      return;
    }
    lightTap();
    setMarkingPaidId(invoiceId);
    try {
      await recoveryService.markInvoicePaid(invoiceId);
      setPaidDueIds((prev) => ({ ...prev, [invoiceId]: true }));
      successPulse();
      onMutationComplete?.();
      showToast({ type: 'success', message: 'Marked as Paid' });
    } catch (error) {
      errorPulse();
      showToast({
        type: 'error',
        message: error instanceof Error ? error.message : 'Unable to mark invoice paid'
      });
    } finally {
      setMarkingPaidId(null);
    }
  };

  const handleSendAllUpi = async (): Promise<void> => {
    const pending = data.dues.filter((d) => !sentDueIds[d.id] && !paidDueIds[d.id]);
    if (pending.length === 0 || sendingAllUpi) {
      return;
    }
    lightTap();
    setSendingAllUpi(true);
    let sentCount = 0;
    try {
      for (const due of pending) {
        await recoveryService.createAndSendPaymentLink(due.id);
        setSentDueIds((prev) => ({ ...prev, [due.id]: true }));
        sentCount += 1;
      }
      successPulse();
      onMutationComplete?.();
      showToast({
        type: 'success',
        message: `Sent ${sentCount} WhatsApp UPI ${sentCount === 1 ? 'follow-up' : 'follow-ups'}`
      });
    } catch (error) {
      errorPulse();
      showToast({
        type: 'error',
        message: error instanceof Error ? error.message : 'Unable to send UPI follow-ups'
      });
    } finally {
      setSendingAllUpi(false);
    }
  };

  const savedUpiId = upiQuery.data?.upiId;

  return (
    <View style={cardSurfaceStyle} className="mt-2 gap-2.5 rounded-2xl border p-3.5">
      <View className="flex-row items-center justify-between">
        <View className="flex-row items-center gap-1.5">
          <Send size={14} strokeWidth={2} color="#16A34A" />
          <Text style={{ fontSize: 13.5, fontWeight: '700', color: colors.textPrimary }}>
            UPI Payment Follow-Ups
          </Text>
        </View>
        <Text
          style={{
            fontSize: 11.5,
            fontWeight: '600',
            fontVariant: ['tabular-nums'],
            color: colors.textMuted
          }}
        >
          {data.dues.length} unpaid
        </Text>
      </View>

      {savedUpiId ? (
        <View
          style={{ backgroundColor: softGreenBg }}
          className="flex-row items-center justify-between rounded-xl px-3 py-2"
        >
          <Text style={{ fontSize: 11.5, fontWeight: '600', color: softGreenText }}>
            UPI ID: {savedUpiId}
          </Text>
          <Text style={{ fontSize: 11, color: softGreenText }}>
            Direct ₹0 fee
          </Text>
        </View>
      ) : upiQuery.isFetched ? (
        <Pressable
          onPress={() => {
            lightTap();
            onOpenConnections();
          }}
          style={{
            backgroundColor: softAmberBg,
            borderColor: isDark ? '#92400E' : '#FDE68A'
          }}
          className="flex-row items-center justify-between rounded-xl border px-3 py-2"
          accessibilityRole="button"
        >
          <Text style={{ fontSize: 11.5, fontWeight: '600', color: softAmberText }}>
            Add your UPI ID to send payment links
          </Text>
          <Text
            style={{
              fontSize: 11.5,
              fontWeight: '700',
              color: isDark ? '#60A5FA' : '#2563EB'
            }}
          >
            Add UPI ID
          </Text>
        </Pressable>
      ) : null}

      {data.dues.length === 0 ? (
        <Text style={{ fontSize: 12.5 }} className="text-[#16A34A]">
          All invoices are already paid.
        </Text>
      ) : (
        <>
          {data.dues.map((due) => {
            const sent = Boolean(sentDueIds[due.id]);
            const paid = Boolean(paidDueIds[due.id]);
            const sending = sendingDueId === due.id;
            const markingPaid = markingPaidId === due.id;
            return (
              <View
                key={due.id}
                style={nestedBoxStyle}
                className="gap-2 rounded-xl border px-3 py-2.5"
              >
                <View className="flex-row items-center justify-between">
                  <View className="flex-1 pr-2">
                    <Text
                      numberOfLines={1}
                      style={{ fontSize: 12.5, fontWeight: '600', color: colors.textPrimary }}
                    >
                      {due.lead.contactName}
                    </Text>
                    <Text
                      style={{
                        fontSize: 11,
                        fontVariant: ['tabular-nums'],
                        color: colors.textMuted
                      }}
                    >
                      {due.invoiceNumber} · {formatPaiseToInr(due.totalPaise)}
                    </Text>
                  </View>
                  {paid ? (
                    <View
                      style={{ backgroundColor: softGreenBg }}
                      className="rounded-full px-2.5 py-0.5"
                    >
                      <Text style={{ fontSize: 11, fontWeight: '700', color: softGreenText }}>
                        Paid
                      </Text>
                    </View>
                  ) : null}
                </View>

                {!paid ? (
                  <View className="flex-row gap-2">
                    <Pressable
                      onPress={() => void handleSendSingleUpi(due.id)}
                      disabled={sending || sent || sendingAllUpi || markingPaid}
                      style={sent ? { backgroundColor: softGreenBg } : undefined}
                      className={`min-h-[32px] flex-1 flex-row items-center justify-center gap-1 rounded-lg px-2.5 ${sent ? '' : 'bg-[#2563EB]'
                        }`}
                      accessibilityRole="button"
                    >
                      {sending ? (
                        <ActivityIndicator size="small" color="#FFFFFF" />
                      ) : (
                        <Text
                          style={{
                            fontSize: 11,
                            fontWeight: '600',
                            color: sent ? softGreenText : '#FFFFFF'
                          }}
                        >
                          {sent ? 'Follow-Up Sent' : 'Send WhatsApp Follow-Up'}
                        </Text>
                      )}
                    </Pressable>

                    <Pressable
                      onPress={() => void handleMarkPaidSingle(due.id)}
                      disabled={markingPaid || sending}
                      style={{
                        backgroundColor: colors.surface,
                        borderColor: colors.border
                      }}
                      className="min-h-[32px] items-center justify-center rounded-lg border px-2.5"
                      accessibilityRole="button"
                    >
                      {markingPaid ? (
                        <ActivityIndicator size="small" color="#16A34A" />
                      ) : (
                        <Text style={{ fontSize: 11, fontWeight: '600', color: colors.textPrimary }}>
                          Mark as Paid
                        </Text>
                      )}
                    </Pressable>
                  </View>
                ) : null}
              </View>
            );
          })}

          <Pressable
            onPress={() => void handleSendAllUpi()}
            disabled={
              sendingAllUpi ||
              data.dues.every((d) => sentDueIds[d.id] || paidDueIds[d.id])
            }
            className="min-h-[40px] flex-row items-center justify-center gap-1.5 rounded-xl bg-[#16A34A] px-3"
            accessibilityRole="button"
          >
            {sendingAllUpi ? (
              <ActivityIndicator size="small" color="#FFFFFF" />
            ) : (
              <>
                <Send size={14} strokeWidth={2} color="#FFFFFF" />
                <Text style={{ fontSize: 12.5, fontWeight: '600' }} className="text-white">
                  {data.dues.every((d) => sentDueIds[d.id] || paidDueIds[d.id])
                    ? 'All Follow-Ups Sent'
                    : `Send All WhatsApp Follow-Ups (${data.dues.filter((d) => !sentDueIds[d.id] && !paidDueIds[d.id]).length
                    })`}
                </Text>
              </>
            )}
          </Pressable>
        </>
      )}
    </View>
  );
}
