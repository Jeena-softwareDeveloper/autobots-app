import AsyncStorage from '@react-native-async-storage/async-storage';
import type { BottomTabScreenProps } from '@react-navigation/bottom-tabs';
import type { CompositeScreenProps } from '@react-navigation/native';
import type { NativeStackScreenProps } from '@react-navigation/native-stack';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import {
  ChevronRight,
  Clock,
  FileSpreadsheet,
  Receipt,
  X
} from 'lucide-react-native';
import React, { type ComponentRef, useEffect, useMemo, useRef, useState } from 'react';
import {
  ActivityIndicator,
  KeyboardAvoidingView,
  type NativeScrollEvent,
  type NativeSyntheticEvent,
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { EmailVerifyBanner } from '../../components/auth/EmailVerifyBanner';
import { ChatComposer, type ComposerQuickAction } from '../../components/chat/ChatComposer';
import { ChatEmptyState, ChatJWallpaper } from '../../components/chat/ChatEmptyState';
import { ChatHeader, type ChatHeaderTab } from '../../components/chat/ChatHeader';
import { FormattedBotMessage } from '../../components/chat/FormattedBotMessage';
import { BOT_BRAND } from '../../config/brand';
import { AppsScreen } from '../apps/AppsScreen';
import {
  SkillActionCard,
  type SkillCardData,
  type SkillKey
} from '../../components/chat/SkillActionCard';
import { WorkspaceSwitcherSheet } from '../../components/settings/WorkspaceSwitcherSheet';
import { JeenuAvatar } from '../../components/ui/JeenuAvatar';
import { ModalSheet } from '../../components/ui/ModalSheet';
import { lightTap } from '../../native/haptics';
import type { RecordedAudioResult } from '../../native/audioRecorder';
import type {
  AppStackParamList,
  MainTabParamList
} from '../../navigation/navigationTypes';
import { activitiesService } from '../../services/activitiesService';
import { billingService } from '../../services/billingService';
import { jeenuService } from '../../services/jeenuService';
import { subscriptionService } from '../../services/subscriptionService';
import { useAuthStore } from '../../store/authStore';
import { useSidebarStore } from '../../store/sidebarStore';
import { useTenantStore } from '../../store/tenantStore';
import { useUiPreferencesStore } from '../../store/uiPreferencesStore';
import { useResponsiveScale } from '../../theme/responsive';
import { DESIGN_TOKENS } from '../../theme/tokens';
import { FONT_FAMILY } from '../../theme/typography';
import { useAppTheme } from '../../theme/useAppTheme';
import type { InvalidateScreenTarget, JeenuUiWidget } from '../../types/jeenu.types';
import type { Lead } from '../../types/lead.types';
import { formatPaiseToInr } from '../../utils/currency';

type Props = CompositeScreenProps<
  BottomTabScreenProps<MainTabParamList, 'HomeTab'>,
  NativeStackScreenProps<AppStackParamList>
>;

const CHAT_RETENTION_MS = 2 * 24 * 60 * 60 * 1000;

interface ChatMessage {
  id: string;
  role: 'user' | 'assistant';
  text: string;
  uiWidget?: JeenuUiWidget | null;
  createdAt?: string;
  isLiveSessionMessage?: boolean;
}

interface PendingFlowItem {
  id: string;
  messageId: string;
  kind: 'GUIDED_QUESTIONS' | 'ACTION_PREVIEW';
  title: string;
  subtitle: string;
  statusLabel: 'Input Needed' | 'Approval Needed';
}

function filterWithinTwoDays(items: ChatMessage[]): ChatMessage[] {
  const cutoffMs = Date.now() - CHAT_RETENTION_MS;
  return items.filter((item) => {
    if (!item.createdAt) {
      return true;
    }
    const ts = Date.parse(item.createdAt);
    return Number.isNaN(ts) || ts >= cutoffMs;
  });
}

function mapUiWidgetToSkillCard(uiWidget?: JeenuUiWidget | null): SkillCardData | null {
  if (!uiWidget) {
    return null;
  }

  switch (uiWidget.type) {
    case 'DASHBOARD_SUMMARY':
      return {
        skill: 'dailyBrief',
        ...uiWidget.data
      };
    case 'INVOICE_DRAFT':
      return {
        skill: 'draftInvoice',
        draft: uiWidget.data.draft
      };
    case 'OVERDUE_DUES':
      return {
        skill: 'overdueDues',
        dues: uiWidget.data.dues,
        overdueTotalPaise: uiWidget.data.overdueTotalPaise,
        overdueCount: uiWidget.data.overdueCount
      };
    case 'HOT_LEADS':
      return {
        skill: 'hotLeads',
        leads: uiWidget.data.leads,
        filterLabel: uiWidget.data.filterLabel
      };
    case 'META_AD_CAMPAIGN':
      return {
        skill: 'metaAdCampaign',
        result: uiWidget.data.result,
        pendingActionId: uiWidget.data.pendingActionId ?? null
      };
    case 'META_AD_PREVIEW':
      return {
        skill: 'metaAdCampaign',
        pendingActionId: uiWidget.data.pendingActionId ?? null,
        result: uiWidget.data.result ?? {
          mode: 'CREATED',
          connected: true,
          adAccountId: null,
          adAccountName: null,
          currency: 'INR',
          campaignId: null,
          adSetId: null,
          adId: null,
          status: 'PAUSED',
          adsManagerUrl: null,
          draft: {
            campaignName: uiWidget.data.headline ?? 'Meta Ad Preview',
            objective: 'OUTCOME_TRAFFIC',
            dailyBudgetInr: uiWidget.data.dailyBudgetInr ?? 300,
            city: uiWidget.data.city ?? 'Local',
            targetAudience: uiWidget.data.targetAudience ?? '3 km Radius',
            headline: uiWidget.data.headline ?? 'Local Promotion',
            primaryText: uiWidget.data.primaryText ?? '',
            destinationUrl: ''
          },
          note: null
        }
      };
    case 'ACTION_PREVIEW':
      return {
        skill: 'actionPreview',
        pendingActionId: uiWidget.data.pendingActionId ?? null,
        executed: Boolean(uiWidget.data.executed),
        appKey: uiWidget.data.appKey,
        displayName: uiWidget.data.displayName,
        logoUrl: uiWidget.data.logoUrl ?? null,
        actionKey: uiWidget.data.actionKey,
        actionName: uiWidget.data.actionName,
        summaryTitle: uiWidget.data.summaryTitle,
        inputs: uiWidget.data.inputs ?? {},
        result: uiWidget.data.result ?? null
      };
    case 'SOCIAL_POST_PREVIEW':
      return {
        skill: 'socialPostPreview',
        pendingActionId: uiWidget.data.pendingActionId ?? null,
        displayName: uiWidget.data.displayName ?? 'Social Post',
        actionName: uiWidget.data.actionName ?? 'Publish Post',
        payload: uiWidget.data.payload ?? {}
      };
    case 'CONNECT_APP':
      return {
        skill: 'connectApp',
        appKey: uiWidget.data.appKey,
        displayName: uiWidget.data.displayName,
        description: uiWidget.data.description,
        authType: uiWidget.data.authType,
        hasPlatformCredentials: uiWidget.data.hasPlatformCredentials,
        requestedGoal: uiWidget.data.requestedGoal,
        searchQuery: uiWidget.data.searchQuery ?? null,
        alternatives: uiWidget.data.alternatives
      };
    case 'ACTION_IDEAS':
      return {
        skill: 'actionIdeas',
        topic: uiWidget.data.topic,
        ideas: uiWidget.data.ideas
      };
    case 'TASK_MENU':
      return {
        skill: 'taskMenu',
        tasks: uiWidget.data.tasks,
        footerHint: uiWidget.data.footerHint
      };
    case 'GUIDED_QUESTIONS':
      if (!uiWidget.data) {
        return null;
      }
      return {
        skill: 'guidedQuestions',
        workflowKey: uiWidget.data.workflowKey,
        title: uiWidget.data.title,
        subtitle: uiWidget.data.subtitle,
        submitLabel: uiWidget.data.submitLabel,
        questions: uiWidget.data.questions
      };
    case 'GENERATIVE_UI':
      if (!uiWidget.data) {
        return null;
      }
      return {
        skill: 'generativeUi',
        data: uiWidget.data
      };
    default:
      return null;
  }
}

export function HomeDashboardScreen({ navigation }: Props): React.JSX.Element {
  const queryClient = useQueryClient();
  const scrollRef = useRef<ComponentRef<typeof ScrollView>>(null);
  const activeTenantId = useTenantStore((s) => s.activeTenantId);
  const activeTenant = useTenantStore((s) => s.activeTenant);
  const profile = useAuthStore((s) => s.profile);
  const openSidebar = useSidebarStore((s) => s.openSidebar);
  const queuedPrompt = useSidebarStore((s) => s.queuedPrompt);
  const homeTabNonce = useSidebarStore((s) => s.homeTabNonce);
  const clearPrompt = useSidebarStore((s) => s.clearPrompt);
  const simpleMode = useUiPreferencesStore((s) => s.simpleMode);
  const { colors, isDark } = useAppTheme();
  const { rf } = useResponsiveScale();

  const [headerTab, setHeaderTab] = useState<ChatHeaderTab>('ai');
  const [switcherOpen, setSwitcherOpen] = useState(false);
  const [attachSheetOpen, setAttachSheetOpen] = useState(false);
  const [pendingFlowsSheetOpen, setPendingFlowsSheetOpen] = useState(false);
  const [triggerVoiceNonce, setTriggerVoiceNonce] = useState(0);
  const [activeSessionId, setActiveSessionId] = useState<string | null>(null);
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [dismissedFlowIds, setDismissedFlowIds] = useState<string[]>([]);
  const [approvedActionIds, setApprovedActionIds] = useState<string[]>([]);
  const [guidedOpenNonceMap, setGuidedOpenNonceMap] = useState<Record<string, number>>({});
  const [hasMoreHistory, setHasMoreHistory] = useState(false);
  const [nextHistoryCursor, setNextHistoryCursor] = useState<string | null>(null);
  const [loadingOlder, setLoadingOlder] = useState(false);
  const [busy, setBusy] = useState(false);
  const lastLoadedTenantRef = useRef<string | null>(null);
  const loadingOlderRef = useRef(false);
  const messageYMapRef = useRef<Record<string, number>>({});

  const chatCacheKey = activeTenantId ? `jeenu_chat_v1_${activeTenantId}` : null;
  const dismissedFlowsStorageKey = activeTenantId
    ? `jeenu_dismissed_flows_v1_${activeTenantId}`
    : null;

  useEffect(() => {
    if (!dismissedFlowsStorageKey) {
      setDismissedFlowIds([]);
      return;
    }
    let cancelled = false;
    void AsyncStorage.getItem(dismissedFlowsStorageKey)
      .then((raw) => {
        if (cancelled || !raw) return;
        const parsed = JSON.parse(raw) as unknown;
        if (Array.isArray(parsed)) {
          setDismissedFlowIds(parsed.map(String));
        }
      })
      .catch(() => {});
    return () => {
      cancelled = true;
    };
  }, [dismissedFlowsStorageKey]);

  useEffect(() => {
    if (!activeTenantId) {
      setMessages([]);
      setActiveSessionId(null);
      setHasMoreHistory(false);
      setNextHistoryCursor(null);
      return;
    }

    let cancelled = false;
    const isTenantSwitch = lastLoadedTenantRef.current !== activeTenantId;
    lastLoadedTenantRef.current = activeTenantId;

    const loadPersistedChat = async (): Promise<void> => {
      if (isTenantSwitch) {
        try {
          const cachedRaw = await AsyncStorage.getItem(`jeenu_chat_v1_${activeTenantId}`);
          if (!cancelled && cachedRaw) {
            const parsed = JSON.parse(cachedRaw) as {
              sessionId?: string | null;
              messages?: ChatMessage[];
            };
            if (Array.isArray(parsed.messages)) {
              const validRecent = filterWithinTwoDays(parsed.messages);
              setActiveSessionId(validRecent.length > 0 ? (parsed.sessionId ?? null) : null);
              setMessages(validRecent);
            }
          } else if (!cancelled) {
            setActiveSessionId(null);
            setMessages([]);
          }
        } catch {
          // ignore local cache read failure
        }
      }

      try {
        const res = await jeenuService.getHistory({ limit: 20 });
        if (cancelled) {
          return;
        }
        setActiveSessionId(res.sessionId);
        setHasMoreHistory(res.hasMore);
        setNextHistoryCursor(res.nextCursor);
        const hydrated: ChatMessage[] = res.messages.map((m) => ({
          id: m.id,
          role: m.role,
          text: m.text,
          uiWidget: m.uiWidget ?? null,
          createdAt: m.createdAt
        }));
        setMessages(hydrated);
        if (res.messages.length > 0) {
          setTimeout(() => {
            scrollRef.current?.scrollToEnd({ animated: false });
          }, 120);
        }
      } catch {
        // retain local cached messages when offline
      }
    };

    void loadPersistedChat();
    return () => {
      cancelled = true;
    };
  }, [activeTenantId]);

  useEffect(() => {
    if (!chatCacheKey) {
      return;
    }
      void AsyncStorage.setItem(
        chatCacheKey,
        JSON.stringify({
          sessionId: activeSessionId,
          messages: filterWithinTwoDays(messages)
            .slice(-20)
            .map(({ isLiveSessionMessage: _drop, ...rest }) => rest)
        })
      ).catch(() => {});
  }, [activeSessionId, chatCacheKey, messages]);

  const loadOlderMessages = async (): Promise<void> => {
    if (
      !activeSessionId ||
      !hasMoreHistory ||
      !nextHistoryCursor ||
      loadingOlderRef.current
    ) {
      return;
    }
    loadingOlderRef.current = true;
    setLoadingOlder(true);
    try {
      const res = await jeenuService.getHistory({
        sessionId: activeSessionId,
        beforeId: nextHistoryCursor,
        limit: 20
      });
      setHasMoreHistory(res.hasMore);
      setNextHistoryCursor(res.nextCursor);
      if (res.messages.length > 0) {
        const older: ChatMessage[] = res.messages.map((m) => ({
          id: m.id,
          role: m.role,
          text: m.text,
          uiWidget: m.uiWidget ?? null,
          createdAt: m.createdAt
        }));
        setMessages((prev) => {
          const existingIds = new Set(prev.map((p) => p.id));
          const uniqueOlder = older.filter((m) => !existingIds.has(m.id));
          return [...uniqueOlder, ...prev];
        });
      }
    } catch {
      // keep existing messages if pagination fails temporarily
    } finally {
      loadingOlderRef.current = false;
      setLoadingOlder(false);
    }
  };

  const handleChatScroll = (event: NativeSyntheticEvent<NativeScrollEvent>): void => {
    if (event.nativeEvent.contentOffset.y <= 48 && hasMoreHistory && !loadingOlderRef.current) {
      void loadOlderMessages();
    }
  };

  const liveActivitiesQuery = useQuery({
    queryKey: ['activities-live', activeTenantId, 'all'],
    queryFn: () => activitiesService.getLiveActivities('all'),
    enabled: Boolean(activeTenantId),
    refetchInterval: 15000,
    staleTime: 10000
  });

  const subscriptionQuery = useQuery({
    queryKey: ['subscription', activeTenantId],
    queryFn: () => subscriptionService.getCurrentSubscription(),
    enabled: Boolean(activeTenantId),
    staleTime: 15000
  });

  const quickActionsQuery = useQuery({
    queryKey: [
      'jeenu-quick-actions',
      activeTenantId,
      activeTenant?.businessName,
      activeTenant?.businessCategory,
      activeTenant?.businessDetails
    ],
    queryFn: () => jeenuService.getQuickActions(),
    enabled: Boolean(activeTenantId),
    staleTime: 1000 * 60 * 30,
    retry: 1
  });

  const activeLeadsCount = liveActivitiesQuery.data?.pipeline.activeLeadsCount ?? 0;
  const pendingDuesCount = liveActivitiesQuery.data?.pipeline.dueInvoicesCount ?? 0;

  const invalidateDashboard = (targets?: InvalidateScreenTarget[]): void => {
    const targetSet = new Set<InvalidateScreenTarget>(
      targets && targets.length > 0 ? targets : ['LIVE_ACTIVITIES', 'MONEY', 'LEADS', 'TASKS_HUB']
    );
    const promises: Array<Promise<unknown>> = [
      queryClient.invalidateQueries({ queryKey: ['dashboard-summary', activeTenantId] }),
      queryClient.invalidateQueries({ queryKey: ['subscription', activeTenantId] })
    ];
    if (targetSet.has('LIVE_ACTIVITIES')) {
      promises.push(queryClient.invalidateQueries({ queryKey: ['activities-live', activeTenantId] }));
      promises.push(queryClient.invalidateQueries({ queryKey: ['app-live-dashboard', activeTenantId] }));
    }
    if (targetSet.has('TASKS_HUB')) {
      promises.push(queryClient.invalidateQueries({ queryKey: ['jeenu-tasks-hub', activeTenantId] }));
    }
    if (targetSet.has('LEADS')) {
      promises.push(queryClient.invalidateQueries({ queryKey: ['leads', activeTenantId] }));
    }
    if (targetSet.has('MONEY')) {
      promises.push(queryClient.invalidateQueries({ queryKey: ['invoices', activeTenantId] }));
      promises.push(queryClient.invalidateQueries({ queryKey: ['recovery-dues', activeTenantId] }));
    }
    void Promise.all(promises);
  };

  const scrollToEnd = (): void => {
    setTimeout(() => {
      scrollRef.current?.scrollToEnd({ animated: true });
    }, 80);
  };

  const appendMessages = (...next: ChatMessage[]): void => {
    const nowIso = new Date().toISOString();
    const stamped = next.map((m) => ({
      ...m,
      createdAt: m.createdAt ?? nowIso
    }));
    setMessages((prev) => [...prev, ...stamped]);
    scrollToEnd();
  };

  const upsertAssistantReply = (replyText: string, uiWidget: JeenuUiWidget | null): void => {
    const nowIso = new Date().toISOString();
    if (uiWidget?.type === 'GENERATIVE_UI' && uiWidget.data.surfaceId) {
      const targetSurfaceId = uiWidget.data.surfaceId;
      let updatedExisting = false;
      setMessages((prev) =>
        prev.map((m) => {
          if (
            !updatedExisting &&
            m.role === 'assistant' &&
            m.uiWidget?.type === 'GENERATIVE_UI' &&
            m.uiWidget.data.surfaceId === targetSurfaceId
          ) {
            updatedExisting = true;
            return {
              ...m,
              text: replyText,
              uiWidget,
              createdAt: nowIso,
              isLiveSessionMessage: true
            };
          }
          return m;
        })
      );
      if (updatedExisting) {
        scrollToEnd();
        return;
      }
    }

    appendMessages({
      id: `a-${Date.now()}-${Math.random()}`,
      role: 'assistant',
      text: replyText,
      uiWidget,
      isLiveSessionMessage: true
    });
  };

  const sendChatMessage = async (text: string): Promise<void> => {
    const trimmed = text.trim();
    if (!trimmed || busy) {
      return;
    }

    const recentHistory = messages.slice(-8).map((entry) => ({
      role: entry.role,
      text: entry.text
    }));

    appendMessages({
      id: `u-${Date.now()}-${Math.random()}`,
      role: 'user',
      text: trimmed
    });
    setBusy(true);

    try {
      const response = await jeenuService.chat({
        message: trimmed,
        sessionId: activeSessionId ?? undefined,
        history: recentHistory
      });
      if (response.sessionId) {
        setActiveSessionId(response.sessionId);
      }
      void queryClient.invalidateQueries({ queryKey: ['jeenu-history', activeTenantId] });
      if (response.invalidateScreens && response.invalidateScreens.length > 0) {
        invalidateDashboard(response.invalidateScreens);
      } else if (
        response.intent === 'DISCOVER_LEADS' ||
        response.intent === 'CAPTURE_LEAD' ||
        response.intent === 'CREATE_META_AD' ||
        response.intent === 'UPDATE_SKILL'
      ) {
        invalidateDashboard(['LIVE_ACTIVITIES', 'LEADS', 'TASKS_HUB']);
      }
      upsertAssistantReply(response.replyText, response.uiWidget ?? null);
    } catch (error) {
      const msg = error instanceof Error ? error.message : 'Something went wrong';
      appendMessages({
        id: `a-${Date.now()}-${Math.random()}`,
        role: 'assistant',
        text: msg,
        uiWidget: null
      });
    } finally {
      setBusy(false);
    }
  };

  const handleSendText = (text: string): void => {
    void sendChatMessage(text);
  };

  const handleVoiceAudioReady = async (audio: RecordedAudioResult): Promise<void> => {
    if (busy) {
      return;
    }
    const placeholderId = `u-${Date.now()}`;
    const recentHistory = messages.slice(-8).map((entry) => ({
      role: entry.role,
      text: entry.text
    }));
    appendMessages({
      id: placeholderId,
      role: 'user',
      text: 'Voice message (transcribing...)'
    });
    setBusy(true);

    try {
      const draft = await billingService.parseVoiceAudio(audio.uri, audio.mimeType);
      const transcript = draft.rawVoiceTranscript?.trim() || 'Voice message';
      setMessages((prev) =>
        prev.map((m) => (m.id === placeholderId ? { ...m, text: transcript } : m))
      );

      if (draft.items && draft.items.length > 0) {
        const assistantDraftText = `Drafted invoice for ${formatPaiseToInr(draft.totalPaise)} from your voice note.`;
        const draftWidget: JeenuUiWidget = {
          type: 'INVOICE_DRAFT',
          data: { draft }
        };
        appendMessages({
          id: `a-${Date.now()}-${Math.random()}`,
          role: 'assistant',
          text: assistantDraftText,
          uiWidget: draftWidget
        });
        void jeenuService
          .recordHistory({
            sessionId: activeSessionId ?? undefined,
            messages: [
              { role: 'user', text: transcript },
              {
                role: 'assistant',
                text: assistantDraftText,
                intent: 'DRAFT_INVOICE',
                uiWidget: draftWidget
              }
            ]
          })
          .then((saved) => {
            if (saved.sessionId) {
              setActiveSessionId(saved.sessionId);
            }
            void queryClient.invalidateQueries({ queryKey: ['jeenu-history', activeTenantId] });
          })
          .catch(() => { });
      } else {
        const chatResponse = await jeenuService.chat({
          message: transcript,
          sessionId: activeSessionId ?? undefined,
          history: recentHistory
        });
        if (chatResponse.sessionId) {
          setActiveSessionId(chatResponse.sessionId);
        }
        void queryClient.invalidateQueries({ queryKey: ['jeenu-history', activeTenantId] });
        if (chatResponse.invalidateScreens && chatResponse.invalidateScreens.length > 0) {
          invalidateDashboard(chatResponse.invalidateScreens);
        } else if (
          chatResponse.intent === 'DISCOVER_LEADS' ||
          chatResponse.intent === 'CAPTURE_LEAD' ||
          chatResponse.intent === 'CREATE_META_AD' ||
          chatResponse.intent === 'UPDATE_SKILL'
        ) {
          invalidateDashboard(['LIVE_ACTIVITIES', 'LEADS', 'TASKS_HUB']);
        }
        upsertAssistantReply(chatResponse.replyText, chatResponse.uiWidget ?? null);
      }
    } catch (error) {
      appendMessages({
        id: `a-${Date.now()}-${Math.random()}`,
        role: 'assistant',
        text:
          error instanceof Error
            ? error.message
            : 'Could not parse voice audio. Try typing or speaking clearly.',
        uiWidget: null
      });
    } finally {
      setBusy(false);
    }
  };

  const handleOpenChatFromLead = (lead: Lead): void => {
    if (!lead.conversation?.id) {
      navigation.navigate('LeadDetail', { leadId: lead.id });
      return;
    }
    navigation.navigate('ChatDetail', {
      conversationId: lead.conversation.id,
      contactName: lead.contactName,
      contactPhone: lead.contactPhone,
      leadStatus: lead.status
    });
  };

  const handleTriggerSkill = (skill: SkillKey): void => {
    switch (skill) {
      case 'dailyBrief':
        void sendChatMessage("Show today's dashboard");
        break;
      case 'hotLeads':
        void sendChatMessage('Show my hot leads');
        break;
      case 'overdueDues':
        void sendChatMessage('Show overdue dues');
        break;
      case 'draftInvoice':
        void sendChatMessage('Draft an invoice');
        break;
      case 'sendUpiLinks':
        void sendChatMessage('Show overdue dues');
        break;
      case 'discoverLeads':
        navigation.navigate('MainTabs', {
          screen: 'CustomersTab',
          params: { segment: 'leads' }
        });
        break;
    }
  };

  const firstName = profile?.fullName?.trim().split(' ')[0] || 'there';
  const businessName = activeTenant?.businessName?.trim() || 'your business';

  useEffect(() => {
    if (homeTabNonce > 0) {
      setHeaderTab('ai');
    }
  }, [homeTabNonce]);

  useEffect(() => {
    if (queuedPrompt && !busy) {
      const promptText = queuedPrompt.text;
      clearPrompt();
      setHeaderTab('ai');
      void sendChatMessage(promptText);
    }
  }, [busy, clearPrompt, queuedPrompt]);

  const { pendingFlows, answeredGuidedIds } = useMemo(() => {
    const dismissedSet = new Set(dismissedFlowIds);
    const approvedSet = new Set(approvedActionIds);
    const answered = new Set<string>();
    const pending: PendingFlowItem[] = [];

    for (let i = 0; i < messages.length; i += 1) {
      const msg = messages[i]!;
      if (msg.role !== 'assistant' || !msg.uiWidget) {
        continue;
      }

      if (msg.uiWidget.type === 'GUIDED_QUESTIONS') {
        const wfKey = (msg.uiWidget.data.workflowKey ?? '').trim();
        let isAnswered = false;
        for (let j = i + 1; j < messages.length; j += 1) {
          const nextMsg = messages[j]!;
          if (nextMsg.role === 'user') {
            if (
              wfKey
                ? nextMsg.text.includes(`[Submitted Answers · ${wfKey}]`)
                : nextMsg.text.includes('[Submitted Answers')
            ) {
              isAnswered = true;
              break;
            }
          }
          if (
            nextMsg.role === 'assistant' &&
            nextMsg.uiWidget?.type === 'GUIDED_QUESTIONS' &&
            nextMsg.uiWidget.data?.workflowKey === wfKey
          ) {
            // Superseded by a newer guided form for the same workflow
            isAnswered = true;
            break;
          }
        }
        if (isAnswered) {
          answered.add(msg.id);
        } else if (!dismissedSet.has(msg.id)) {
          pending.push({
            id: msg.id,
            messageId: msg.id,
            kind: 'GUIDED_QUESTIONS',
            title: msg.uiWidget.data?.title || 'Details Needed',
            subtitle:
              msg.uiWidget.data?.subtitle ||
              `${(msg.uiWidget.data?.questions ?? []).length} quick questions waiting`,
            statusLabel: 'Input Needed'
          });
        }
      } else if (msg.uiWidget.type === 'ACTION_PREVIEW') {
        const previewData = msg.uiWidget.data;
        const pId = previewData.pendingActionId ?? null;
        const alreadyDone =
          previewData.executed === true || (pId !== null && approvedSet.has(pId));
        if (!alreadyDone && !dismissedSet.has(msg.id)) {
          pending.push({
            id: msg.id,
            messageId: msg.id,
            kind: 'ACTION_PREVIEW',
            title:
              previewData.summaryTitle ||
              previewData.actionName ||
              previewData.displayName ||
              'Action Approval',
            subtitle: previewData.displayName
              ? `${previewData.displayName} · Ready to approve`
              : 'Ready for confirmation',
            statusLabel: 'Approval Needed'
          });
        }
      }
    }

    return {
      pendingFlows: pending,
      answeredGuidedIds: answered
    };
  }, [approvedActionIds, dismissedFlowIds, messages]);

  useEffect(() => {
    if (pendingFlowsSheetOpen && pendingFlows.length === 0) {
      setPendingFlowsSheetOpen(false);
    }
  }, [pendingFlows.length, pendingFlowsSheetOpen]);

  const handleDismissPendingFlow = (flowId: string): void => {
    lightTap();
    setDismissedFlowIds((prev) => {
      if (prev.includes(flowId)) return prev;
      const updated = [...prev, flowId].slice(-60);
      if (dismissedFlowsStorageKey) {
        void AsyncStorage.setItem(dismissedFlowsStorageKey, JSON.stringify(updated)).catch(
          () => {}
        );
      }
      return updated;
    });
  };

  const handleResumePendingFlow = (flow: PendingFlowItem): void => {
    lightTap();
    setPendingFlowsSheetOpen(false);
    if (flow.kind === 'GUIDED_QUESTIONS') {
      setTimeout(() => {
        setGuidedOpenNonceMap((prev) => ({
          ...prev,
          [flow.messageId]: (prev[flow.messageId] ?? 0) + 1
        }));
      }, 180);
      return;
    }

    const y = messageYMapRef.current[flow.messageId];
    if (typeof y === 'number') {
      setTimeout(() => {
        scrollRef.current?.scrollTo({ y: Math.max(0, y - 12), animated: true });
      }, 180);
    } else {
      scrollToEnd();
    }
  };

  const handleMarkActionExecuted = (pendingActionId: string): void => {
    setApprovedActionIds((prev) =>
      prev.includes(pendingActionId) ? prev : [...prev, pendingActionId]
    );
  };

  const recentTasks: ComposerQuickAction[] = useMemo(() => {
    const pills: ComposerQuickAction[] = [];

    pills.push({
      key: 'try_skills',
      label: 'Try Skills',
      iconKind: 'skills',
      onPress: () => navigation.navigate('TenantSkills')
    });

    const aiActions = quickActionsQuery.data?.actions ?? [];
    if (aiActions.length > 0) {
      for (const action of aiActions) {
        pills.push({
          key: `ai_${action.key}`,
          label: action.label,
          iconKind: action.iconKind,
          dotColor:
            action.iconKind === 'dot'
              ? /due|emi|collect|pay/i.test(action.label)
                ? DESIGN_TOKENS.statusPendingDot
                : DESIGN_TOKENS.statusActiveDot
              : undefined,
          onPress: () => void sendChatMessage(action.prompt)
        });
      }
      return pills;
    }

    pills.push(
      {
        key: 'create_ads',
        label: 'Create Ads',
        iconKind: 'ads',
        onPress: () =>
          void sendChatMessage(
            `Prepare a local Meta ad campaign for ${activeTenant?.businessName ?? 'my business'}`
          )
      },
      {
        key: 'voice_bill',
        label: 'Voice Bill',
        iconKind: 'dot',
        dotColor: DESIGN_TOKENS.statusActiveDot,
        onPress: () => setTriggerVoiceNonce((n) => n + 1)
      },
      {
        key: 'pending_dues',
        label: pendingDuesCount > 0 ? `${pendingDuesCount} Pending Dues` : 'Pending Dues',
        iconKind: 'dot',
        dotColor: DESIGN_TOKENS.statusPendingDot,
        onPress: () => void sendChatMessage('Show pending dues')
      }
    );

    if (activeLeadsCount > 0) {
      pills.push({
        key: 'active_leads',
        label: `${activeLeadsCount} Active Leads`,
        iconKind: 'dot',
        dotColor: DESIGN_TOKENS.statusActiveDot,
        onPress: () => void sendChatMessage('Show hot leads')
      });
    }

    return pills;
  }, [
    activeLeadsCount,
    activeTenant?.businessName,
    navigation,
    pendingDuesCount,
    quickActionsQuery.data?.actions
  ]);

  return (
    <SafeAreaView
      edges={['top', 'left', 'right']}
      style={[styles.container, { backgroundColor: colors.canvas }]}
    >
      <ChatHeader
        activeTab={headerTab}
        onSelectTab={setHeaderTab}
        onPressMenu={openSidebar}
        onPressTasksHub={() => navigation.navigate('AiTasksHub')}
        onPressNotifications={() => navigation.navigate('ActivitiesTab')}
        hasNotificationDot={pendingDuesCount > 0 || activeLeadsCount > 0}
      />

      <EmailVerifyBanner />

      {headerTab === 'apps' ? (
        <View style={styles.flexOne}>
          <AppsScreen embedded />
        </View>
      ) : (
        <>

          <KeyboardAvoidingView
            style={styles.flexOne}
            behavior="padding"
          >
            <View style={styles.flexOne}>
              <ChatJWallpaper />
              <ScrollView
                ref={scrollRef}
                style={styles.flexOne}
                contentContainerStyle={
                  messages.length === 0
                    ? styles.emptyScrollContent
                    : styles.messagesScrollContent
                }
                keyboardShouldPersistTaps="handled"
                showsVerticalScrollIndicator={false}
                overScrollMode="never"
                scrollEventThrottle={100}
                onScroll={handleChatScroll}
                maintainVisibleContentPosition={{ minIndexForVisible: 0 }}
              >
                {messages.length === 0 ? (
                  <ChatEmptyState
                    ownerName={firstName}
                    businessName={businessName}
                    simpleMode={simpleMode}
                    disabled={busy}
                    onPressVoiceBill={() => setTriggerVoiceNonce((n) => n + 1)}
                    onPressQuickPrompt={(prompt) => void sendChatMessage(prompt)}
                  />
                ) : (
                  <>
                    {hasMoreHistory ? (
                      <TouchableOpacity
                        activeOpacity={0.75}
                        disabled={loadingOlder}
                        onPress={() => void loadOlderMessages()}
                        style={[
                          styles.loadOlderPill,
                          {
                            backgroundColor: colors.surface,
                            borderColor: colors.border
                          }
                        ]}
                        accessibilityRole="button"
                      >
                        <Text
                          style={[
                            styles.loadOlderText,
                            { fontSize: rf(12), color: colors.textSecondary }
                          ]}
                        >
                          {loadingOlder ? 'Loading earlier messages...' : 'Load earlier messages'}
                        </Text>
                      </TouchableOpacity>
                    ) : null}

                    {messages.map((msg) =>
                      msg.role === 'user' ? (
                        <View
                          key={msg.id}
                          onLayout={(e) => {
                            messageYMapRef.current[msg.id] = e.nativeEvent.layout.y;
                          }}
                          style={styles.userBubbleRow}
                        >
                          <View
                            style={[
                              styles.userBubble,
                              {
                                backgroundColor: isDark
                                  ? '#1E3A8A'
                                  : DESIGN_TOKENS.userBubbleBg,
                                borderColor: isDark ? '#3B82F6' : '#DCE4FF'
                              }
                            ]}
                          >
                            <Text
                              style={[
                                styles.userBubbleText,
                                {
                                  fontSize: rf(15),
                                  lineHeight: rf(21.5),
                                  color: colors.textPrimary
                                }
                              ]}
                            >
                              {msg.text}
                            </Text>
                          </View>
                        </View>
                      ) : msg.uiWidget?.type === 'GENERATIVE_UI' ||
                        msg.uiWidget?.type === 'ACTION_IDEAS' ||
                        msg.uiWidget?.type === 'ACTION_PREVIEW' ||
                        msg.uiWidget?.type === 'META_AD_CAMPAIGN' ||
                        msg.uiWidget?.type === 'META_AD_PREVIEW' ||
                        msg.uiWidget?.type === 'SOCIAL_POST_PREVIEW' ? (
                        <View
                          key={msg.id}
                          onLayout={(e) => {
                            messageYMapRef.current[msg.id] = e.nativeEvent.layout.y;
                          }}
                          style={styles.standaloneCardWrap}
                        >
                          {(() => {
                            const widgetCard = mapUiWidgetToSkillCard(msg.uiWidget);
                            if (!widgetCard) {
                              return null;
                            }
                            return (
                              <SkillActionCard
                                data={widgetCard}
                                autoOpenGuided={
                                  Boolean(msg.isLiveSessionMessage) &&
                                  !answeredGuidedIds.has(msg.id)
                                }
                                guidedInitiallySubmitted={answeredGuidedIds.has(msg.id)}
                                guidedOpenNonce={guidedOpenNonceMap[msg.id] ?? 0}
                                onActionExecuted={handleMarkActionExecuted}
                                onTriggerSkill={handleTriggerSkill}
                                onOpenLeads={() =>
                                  navigation.navigate('MainTabs', {
                                    screen: 'CustomersTab',
                                    params: { segment: 'leads' }
                                  })
                                }
                                onOpenLeadDetail={(leadId) =>
                                  navigation.navigate('LeadDetail', { leadId })
                                }
                                onOpenChat={handleOpenChatFromLead}
                                onOpenInvoice={(invoiceId) =>
                                  navigation.navigate('InvoiceDetail', { invoiceId })
                                }
                                onOpenDues={() =>
                                  navigation.navigate('MainTabs', {
                                    screen: 'MoneyTab',
                                    params: { segment: 'recovery' }
                                  })
                                }
                                onOpenConnections={() => navigation.navigate('Apps')}
                                onOpenApps={(appKey, autoConnect, searchQuery) =>
                                  navigation.navigate(
                                    'Apps',
                                    appKey || searchQuery
                                      ? {
                                          focusAppKey: appKey,
                                          autoConnect,
                                          initialSearch: searchQuery,
                                          searchTrigger: Date.now()
                                        }
                                      : undefined
                                  )
                                }
                                onRunPrompt={(prompt) => {
                                  void sendChatMessage(prompt);
                                }}
                                onMutationComplete={invalidateDashboard}
                              />
                            );
                          })()}
                        </View>
                      ) : (
                        <View
                          key={msg.id}
                          onLayout={(e) => {
                            messageYMapRef.current[msg.id] = e.nativeEvent.layout.y;
                          }}
                          style={styles.assistantRow}
                        >
                          <View style={styles.assistantAvatarCol}>
                            <JeenuAvatar size="sm" />
                          </View>
                          <View style={styles.flexOne}>
                            <View style={styles.assistantMetaRow}>
                              <Text
                                style={[
                                  styles.assistantName,
                                  { fontSize: rf(14), color: colors.textPrimary }
                                ]}
                              >
                                {BOT_BRAND.name}
                              </Text>
                              {businessName ? (
                                <View
                                  style={[
                                    styles.assistantBizChip,
                                    {
                                      backgroundColor: isDark ? '#27272A' : '#EEF2F6'
                                    }
                                  ]}
                                >
                                  <Text
                                    numberOfLines={1}
                                    style={[
                                      styles.assistantBizText,
                                      { fontSize: rf(11), color: colors.textSecondary }
                                    ]}
                                  >
                                    {businessName}
                                  </Text>
                                </View>
                              ) : null}
                            </View>
                            <FormattedBotMessage
                              text={msg.text}
                              hasWidget={Boolean(msg.uiWidget)}
                              onRunPrompt={(prompt) => void sendChatMessage(prompt)}
                            />
                            {(() => {
                              const widgetCard = mapUiWidgetToSkillCard(msg.uiWidget);
                              if (!widgetCard) {
                                return null;
                              }
                              return (
                                <SkillActionCard
                                  data={widgetCard}
                                  autoOpenGuided={
                                    Boolean(msg.isLiveSessionMessage) &&
                                    !answeredGuidedIds.has(msg.id)
                                  }
                                  guidedInitiallySubmitted={answeredGuidedIds.has(msg.id)}
                                  guidedOpenNonce={guidedOpenNonceMap[msg.id] ?? 0}
                                  onActionExecuted={handleMarkActionExecuted}
                                  onTriggerSkill={handleTriggerSkill}
                                  onOpenLeads={() =>
                                    navigation.navigate('MainTabs', {
                                      screen: 'CustomersTab',
                                      params: { segment: 'leads' }
                                    })
                                  }
                                  onOpenLeadDetail={(leadId) =>
                                    navigation.navigate('LeadDetail', { leadId })
                                  }
                                  onOpenChat={handleOpenChatFromLead}
                                  onOpenInvoice={(invoiceId) =>
                                    navigation.navigate('InvoiceDetail', { invoiceId })
                                  }
                                  onOpenDues={() =>
                                    navigation.navigate('MainTabs', {
                                      screen: 'MoneyTab',
                                      params: { segment: 'recovery' }
                                    })
                                  }
                                  onOpenConnections={() => navigation.navigate('Apps')}
                                  onOpenApps={(appKey, autoConnect, searchQuery) =>
                                    navigation.navigate(
                                      'Apps',
                                      appKey || searchQuery
                                        ? {
                                            focusAppKey: appKey,
                                            autoConnect,
                                            initialSearch: searchQuery,
                                            searchTrigger: Date.now()
                                          }
                                        : undefined
                                    )
                                  }
                                  onRunPrompt={(prompt) => {
                                    void sendChatMessage(prompt);
                                  }}
                                  onMutationComplete={invalidateDashboard}
                                />
                              );
                            })()}
                          </View>
                        </View>
                      )
                    )}

                    {busy ? (
                      <View style={styles.busyRow}>
                        <JeenuAvatar size="sm" />
                        <View
                          style={[
                            styles.busyBubble,
                            {
                              backgroundColor: colors.surface,
                              borderColor: colors.border
                            }
                          ]}
                        >
                          <ActivityIndicator
                            size="small"
                            color={isDark ? '#60A5FA' : '#0052CC'}
                          />
                          <Text
                            style={[
                              styles.busyText,
                              { fontSize: rf(13), color: colors.textSecondary }
                            ]}
                          >
                            Jeenu is thinking...
                          </Text>
                        </View>
                      </View>
                    ) : null}
                  </>
                )}
              </ScrollView>
            </View>

        {pendingFlows.length > 0 ? (
          <View style={styles.pendingFlowsBarWrap}>
            <TouchableOpacity
              activeOpacity={0.85}
              onPress={() => {
                lightTap();
                setPendingFlowsSheetOpen(true);
              }}
              style={[
                styles.pendingFlowsPill,
                {
                  backgroundColor: isDark ? '#451A03' : '#FFFBEB',
                  borderColor: isDark ? '#B45309' : '#FCD34D'
                }
              ]}
              accessibilityRole="button"
              accessibilityLabel={`Open ${pendingFlows.length} pending flows`}
            >
              <Clock
                size={14}
                strokeWidth={2.2}
                color={isDark ? '#FBBF24' : '#B45309'}
              />
              <Text
                numberOfLines={1}
                style={[
                  styles.pendingFlowsPillText,
                  {
                    fontSize: rf(12.2),
                    color: isDark ? '#FDE68A' : '#92400E'
                  }
                ]}
              >
                {pendingFlows.length === 1
                  ? `1 Pending Flow · ${pendingFlows[0]!.title}`
                  : `${pendingFlows.length} Pending Flows · Tap to resume`}
              </Text>
              <ChevronRight
                size={14}
                strokeWidth={2.2}
                color={isDark ? '#FBBF24' : '#B45309'}
              />
            </TouchableOpacity>
          </View>
        ) : null}

        <ChatComposer
          onSendText={handleSendText}
          onVoiceAudioReady={(audio) => void handleVoiceAudioReady(audio)}
          onPressAttach={() => setAttachSheetOpen(true)}
          quickActions={recentTasks}
          triggerVoiceNonce={triggerVoiceNonce}
          busy={busy}
        />
      </KeyboardAvoidingView>
        </>
      )}

      <ModalSheet
        visible={attachSheetOpen}
        title="Quick Upload & Billing"
        onClose={() => setAttachSheetOpen(false)}
      >
        <View style={styles.attachSheetList}>
          <TouchableOpacity
            activeOpacity={0.82}
            onPress={() => {
              lightTap();
              setAttachSheetOpen(false);
              navigation.navigate('KnowledgeBase');
            }}
            style={[
              styles.attachOptionCard,
              {
                backgroundColor: isDark ? colors.elevated : '#F8FAFC',
                borderColor: colors.border
              }
            ]}
            accessibilityRole="button"
          >
            <View
              style={[
                styles.attachOptionIcon,
                { backgroundColor: isDark ? '#172554' : '#EFF6FF' }
              ]}
            >
              <FileSpreadsheet
                size={18}
                strokeWidth={2}
                color={isDark ? '#60A5FA' : '#0052CC'}
              />
            </View>
            <View style={styles.flexOne}>
              <Text
                style={[
                  styles.attachOptionTitle,
                  { fontSize: rf(14.5), color: colors.textPrimary }
                ]}
              >
                Upload Price List or Catalog
              </Text>
              <Text
                style={[
                  styles.attachOptionSub,
                  { fontSize: rf(12), color: colors.textMuted }
                ]}
              >
                PDF, Excel (.xlsx/.csv) or FAQ for AI quoting
              </Text>
            </View>
          </TouchableOpacity>

          <TouchableOpacity
            activeOpacity={0.82}
            onPress={() => {
              lightTap();
              setAttachSheetOpen(false);
              navigation.navigate('MainTabs', {
                screen: 'MoneyTab',
                params: { segment: 'billing' }
              });
            }}
            style={[
              styles.attachOptionCard,
              {
                backgroundColor: isDark ? colors.elevated : '#F8FAFC',
                borderColor: colors.border
              }
            ]}
            accessibilityRole="button"
          >
            <View
              style={[
                styles.attachOptionIcon,
                { backgroundColor: isDark ? '#052E16' : '#ECFDF5' }
              ]}
            >
              <Receipt
                size={18}
                strokeWidth={2}
                color={isDark ? '#4ADE80' : '#16A34A'}
              />
            </View>
            <View style={styles.flexOne}>
              <Text
                style={[
                  styles.attachOptionTitle,
                  { fontSize: rf(14.5), color: colors.textPrimary }
                ]}
              >
                Create GST Invoice / Receipt
              </Text>
              <Text
                style={[
                  styles.attachOptionSub,
                  { fontSize: rf(12), color: colors.textMuted }
                ]}
              >
                Generate &amp; send PDF bill with UPI link
              </Text>
            </View>
          </TouchableOpacity>
        </View>
      </ModalSheet>

      <ModalSheet
        visible={pendingFlowsSheetOpen}
        title="Pending Flows"
        onClose={() => setPendingFlowsSheetOpen(false)}
      >
        <View style={styles.pendingSheetList}>
          {pendingFlows.map((flow) => {
            const isApproval = flow.kind === 'ACTION_PREVIEW';
            return (
              <View
                key={flow.id}
                style={[
                  styles.pendingSheetRow,
                  {
                    backgroundColor: isDark ? colors.elevated : '#F8FAFC',
                    borderColor: colors.border
                  }
                ]}
              >
                <TouchableOpacity
                  activeOpacity={0.8}
                  onPress={() => handleResumePendingFlow(flow)}
                  style={styles.pendingSheetMainTap}
                  accessibilityRole="button"
                >
                  <View style={styles.pendingSheetTitleRow}>
                    <Text
                      numberOfLines={1}
                      style={[
                        styles.pendingSheetTitle,
                        { fontSize: rf(14), color: colors.textPrimary }
                      ]}
                    >
                      {flow.title}
                    </Text>
                    <View
                      style={[
                        styles.pendingStatusBadge,
                        {
                          backgroundColor: isApproval
                            ? isDark
                              ? '#052E16'
                              : '#DCFCE7'
                            : isDark
                              ? '#451A03'
                              : '#FEF3C7'
                        }
                      ]}
                    >
                      <Text
                        style={[
                          styles.pendingStatusText,
                          {
                            color: isApproval
                              ? isDark
                                ? '#4ADE80'
                                : '#15803D'
                              : isDark
                                ? '#FCD34D'
                                : '#B45309'
                          }
                        ]}
                      >
                        {flow.statusLabel}
                      </Text>
                    </View>
                  </View>
                  <Text
                    numberOfLines={1}
                    style={[
                      styles.pendingSheetSub,
                      { fontSize: rf(12), color: colors.textSecondary }
                    ]}
                  >
                    {flow.subtitle}
                  </Text>
                </TouchableOpacity>
                <TouchableOpacity
                  activeOpacity={0.75}
                  hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
                  onPress={() => handleDismissPendingFlow(flow.id)}
                  style={[
                    styles.pendingDismissBtn,
                    { backgroundColor: isDark ? '#27272A' : '#E2E8F0' }
                  ]}
                  accessibilityRole="button"
                  accessibilityLabel={`Dismiss ${flow.title}`}
                >
                  <X size={14} strokeWidth={2.2} color={colors.textSecondary} />
                </TouchableOpacity>
              </View>
            );
          })}
        </View>
      </ModalSheet>

      <WorkspaceSwitcherSheet
        visible={switcherOpen}
        onClose={() => setSwitcherOpen(false)}
      />
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1
  },
  flexOne: {
    flex: 1
  },
  planWarningBanner: {
    marginHorizontal: 14,
    marginTop: 8,
    borderRadius: 12,
    borderWidth: 1,
    paddingHorizontal: 12,
    paddingVertical: 9,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 10
  },
  planBannerTrialLight: {
    backgroundColor: '#FFFBEB',
    borderColor: '#FDE68A'
  },
  planBannerTrialDark: {
    backgroundColor: '#451A03',
    borderColor: '#B45309'
  },
  planBannerUrgentLight: {
    backgroundColor: '#FEF2F2',
    borderColor: '#FECACA'
  },
  planBannerUrgentDark: {
    backgroundColor: '#450A0A',
    borderColor: '#B91C1C'
  },
  planBannerLeft: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8
  },
  planBannerText: {
    flex: 1,
    fontFamily: FONT_FAMILY.semibold
  },
  planPayButton: {
    borderRadius: 999,
    paddingHorizontal: 12,
    paddingVertical: 6,
    flexShrink: 0
  },
  planPayButtonText: {
    color: '#FFFFFF',
    fontFamily: FONT_FAMILY.bold
  },
  emptyScrollContent: {
    flexGrow: 1,
    justifyContent: 'center',
    paddingHorizontal: 16,
    paddingVertical: 16
  },
  messagesScrollContent: {
    paddingHorizontal: 16,
    paddingTop: 12,
    paddingBottom: 16,
    gap: 12
  },
  loadOlderPill: {
    alignSelf: 'center',
    borderRadius: 999,
    borderWidth: 1,
    paddingHorizontal: 14,
    paddingVertical: 6,
    marginBottom: 4
  },
  loadOlderText: {
    fontFamily: FONT_FAMILY.semibold
  },
  userBubbleRow: {
    alignItems: 'flex-end'
  },
  userBubble: {
    maxWidth: '84%',
    borderRadius: 18,
    borderTopRightRadius: 4,
    borderWidth: 1,
    paddingHorizontal: 14,
    paddingVertical: 10
  },
  userBubbleText: {
    fontFamily: FONT_FAMILY.medium
  },
  assistantRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 10
  },
  standaloneCardWrap: {
    width: '100%'
  },
  assistantAvatarCol: {
    paddingTop: 2
  },
  assistantMetaRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginBottom: 4
  },
  assistantName: {
    fontFamily: FONT_FAMILY.bold,
    fontWeight: '700'
  },
  assistantBizChip: {
    borderRadius: 6,
    paddingHorizontal: 7,
    paddingVertical: 2
  },
  assistantBizText: {
    fontFamily: FONT_FAMILY.medium
  },
  assistantText: {
    fontFamily: FONT_FAMILY.regular
  },
  busyRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10
  },
  busyBubble: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    borderRadius: 16,
    borderWidth: 1,
    paddingHorizontal: 12,
    paddingVertical: 8
  },
  busyText: {
    fontFamily: FONT_FAMILY.medium
  },
  attachSheetList: {
    gap: 10
  },
  attachOptionCard: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    borderRadius: 14,
    borderWidth: 1,
    padding: 13
  },
  attachOptionIcon: {
    width: 38,
    height: 38,
    borderRadius: 11,
    alignItems: 'center',
    justifyContent: 'center'
  },
  attachOptionTitle: {
    fontFamily: FONT_FAMILY.semibold
  },
  attachOptionSub: {
    marginTop: 2,
    fontFamily: FONT_FAMILY.regular
  },
  pendingFlowsBarWrap: {
    paddingHorizontal: 14,
    paddingTop: 4,
    paddingBottom: 2
  },
  pendingFlowsPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 7,
    borderRadius: 999,
    borderWidth: 1,
    paddingHorizontal: 12,
    paddingVertical: 7
  },
  pendingFlowsPillText: {
    flex: 1,
    fontFamily: FONT_FAMILY.semibold
  },
  pendingSheetList: {
    gap: 10
  },
  pendingSheetRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    borderRadius: 14,
    borderWidth: 1,
    padding: 12
  },
  pendingSheetMainTap: {
    flex: 1,
    gap: 4
  },
  pendingSheetTitleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 8
  },
  pendingSheetTitle: {
    flex: 1,
    fontFamily: FONT_FAMILY.bold,
    fontWeight: '700'
  },
  pendingStatusBadge: {
    borderRadius: 999,
    paddingHorizontal: 8,
    paddingVertical: 2
  },
  pendingStatusText: {
    fontFamily: FONT_FAMILY.bold,
    fontSize: 10.5
  },
  pendingSheetSub: {
    fontFamily: FONT_FAMILY.regular
  },
  pendingDismissBtn: {
    width: 28,
    height: 28,
    borderRadius: 999,
    alignItems: 'center',
    justifyContent: 'center'
  }
});
