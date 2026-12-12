import AsyncStorage from '@react-native-async-storage/async-storage';
import type { BottomTabScreenProps } from '@react-navigation/bottom-tabs';
import type { CompositeScreenProps } from '@react-navigation/native';
import type { NativeStackScreenProps } from '@react-navigation/native-stack';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import {
  ArrowDown,
  FileSpreadsheet,
  Receipt,
  X
} from 'lucide-react-native';
import React, { type ComponentRef, useEffect, useMemo, useRef, useState } from 'react';
import {
  AppState,
  KeyboardAvoidingView,
  Linking,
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
import { AutomationsPanel } from '../../components/automations/AutomationsPanel';
import { BlueprintRevealSheet } from '../../components/automations/BlueprintRevealSheet';
import { AutopilotCard } from '../../components/chat/AutopilotCard';
import { ChatComposer, type ComposerQuickAction } from '../../components/chat/ChatComposer';
import { ChatEmptyState, ChatJWallpaper } from '../../components/chat/ChatEmptyState';
import { ChatHeader, type ChatHeaderTab } from '../../components/chat/ChatHeader';
import { FormattedBotMessage } from '../../components/chat/FormattedBotMessage';
import { DancingBot } from '../../components/chat/DancingBot';
import { NotificationsSheet } from '../../components/dashboard/NotificationsSheet';
import { syncActiveAssistantName, useAssistantName } from '../../store/assistantNameStore';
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
import { readDailyChatCache, writeDailyChatCache } from '../../services/dailyChatCache';
import { jeenuService } from '../../services/jeenuService';
import { subscriptionService } from '../../services/subscriptionService';
import { autopilotService, workflowService } from '../../services/workflowService';
import { useAuthStore } from '../../store/authStore';
import { useSidebarStore } from '../../store/sidebarStore';
import { useTenantStore } from '../../store/tenantStore';
import { useUiPreferencesStore } from '../../store/uiPreferencesStore';
import { useResponsiveScale } from '../../theme/responsive';
import { DESIGN_TOKENS } from '../../theme/tokens';
import { FONT_FAMILY } from '../../theme/typography';
import { useAppTheme } from '../../theme/useAppTheme';
import type { ActivityMovementTarget } from '../../types/activities.types';
import type {
  InvalidateScreenTarget,
  JeenuChatAttachment,
  JeenuChatHistoryResult,
  JeenuPendingAction,
  JeenuPersistedMessage,
  JeenuUiWidget
} from '../../types/jeenu.types';
import type { Lead } from '../../types/lead.types';
import type {
  AutopilotCardAction,
  AutopilotCardStatus,
  BlueprintChecklistItem,
  WorkflowListItem
} from '../../types/workflow.types';
import { formatPaiseToInr } from '../../utils/currency';
import { istDateKey, msUntilNextIstMidnight } from '../../utils/istDay';

type Props = CompositeScreenProps<
  BottomTabScreenProps<MainTabParamList, 'HomeTab'>,
  NativeStackScreenProps<AppStackParamList>
>;

const CHAT_RETENTION_MS = 2 * 24 * 60 * 60 * 1000;
/** How far (px) above the latest message the chat must be before the jump-down arrow appears. */
const SCROLL_ARROW_THRESHOLD = 240;
interface ChatMessage {
  id: string;
  role: 'user' | 'assistant';
  text: string;
  uiWidget?: JeenuUiWidget | null;
  createdAt?: string;
  isLiveSessionMessage?: boolean;
}

function toChatMessage(m: JeenuPersistedMessage): ChatMessage {
  return {
    id: m.id,
    role: m.role,
    text: m.text,
    uiWidget: m.uiWidget ?? null,
    createdAt: m.createdAt
  };
}

function toPersistedMessage(m: ChatMessage): JeenuPersistedMessage {
  return {
    id: m.id,
    role: m.role,
    text: m.text,
    uiWidget: m.uiWidget ?? null,
    createdAt: m.createdAt ?? new Date().toISOString()
  };
}

function widgetPendingActionId(widget?: JeenuUiWidget | null): string | null {
  const data = (widget as { data?: { pendingActionId?: unknown } } | null | undefined)?.data;
  return typeof data?.pendingActionId === 'string' ? data.pendingActionId : null;
}

function formatAppKey(appKey: string): string {
  return appKey.replace(/[_-]+/g, ' ').replace(/\b\w/g, (c) => c.toUpperCase());
}

interface PendingFlowItem {
  id: string;
  messageId: string;
  /** PENDING_ACTION: a server-side approval whose chat card is no longer in view. */
  kind: 'GUIDED_QUESTIONS' | 'ACTION_PREVIEW' | 'AUTOPILOT' | 'PENDING_ACTION';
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
  const [showScrollDown, setShowScrollDown] = useState(false);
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
  const assistantName = useAssistantName();
  const [switcherOpen, setSwitcherOpen] = useState(false);
  const [attachSheetOpen, setAttachSheetOpen] = useState(false);
  const [pendingFlowsSheetOpen, setPendingFlowsSheetOpen] = useState(false);
  const [notificationsSheetOpen, setNotificationsSheetOpen] = useState(false);
  const [automationsSheetOpen, setAutomationsSheetOpen] = useState(false);
  const [revealOpen, setRevealOpen] = useState(false);
  const [revealDismissed, setRevealDismissed] = useState(false);
  const [autopilotBusy, setAutopilotBusy] = useState<{ suggestionId: string; actionId: string } | null>(null);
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

  const [carriedFlows, setCarriedFlows] = useState<ChatMessage[]>([]);
  const [pendingActions, setPendingActions] = useState<JeenuPendingAction[]>([]);
  const [chatReloadNonce, setChatReloadNonce] = useState(0);
  const chatDayRef = useRef<string>(istDateKey());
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

  const resetToMorningState = (): void => {
    setMessages([]);
    setActiveSessionId(null);
    setHasMoreHistory(false);
    setNextHistoryCursor(null);
  };

  const applyChatHistory = (res: JeenuChatHistoryResult): void => {
    syncActiveAssistantName(res.assistantName);
    chatDayRef.current = res.dayKey ?? istDateKey();
    setActiveSessionId(res.sessionId);
    setHasMoreHistory(res.hasMore);
    setNextHistoryCursor(res.nextCursor);
    setMessages(res.messages.map(toChatMessage));
    setCarriedFlows((res.pendingCarryOver ?? []).map(toChatMessage));
    setPendingActions(res.pendingActions ?? []);
  };

  useEffect(() => {
    if (!activeTenantId) {
      resetToMorningState();
      setCarriedFlows([]);
      setPendingActions([]);
      return;
    }

    let cancelled = false;
    const isTenantSwitch = lastLoadedTenantRef.current !== activeTenantId;
    lastLoadedTenantRef.current = activeTenantId;

    const loadTodayChat = async (): Promise<void> => {
      if (isTenantSwitch) {
        // The cache is ignored once the IST day changes, so yesterday's bubbles never flash.
        const cached = await readDailyChatCache(activeTenantId);
        if (cancelled) return;
        if (cached) {
          chatDayRef.current = cached.dayKey;
          setActiveSessionId(cached.sessionId);
          setMessages(cached.messages.map(toChatMessage));
          setCarriedFlows(cached.pendingCarryOver.map(toChatMessage));
          setPendingActions(cached.pendingActions);
        } else {
          resetToMorningState();
          setCarriedFlows([]);
          setPendingActions([]);
        }
      }

      try {
        const res = await jeenuService.getHistory({ limit: 20 });
        if (cancelled) return;
        applyChatHistory(res);
        if (res.messages.length > 0) {
          setTimeout(() => {
            scrollRef.current?.scrollToEnd({ animated: false });
          }, 120);
        }
      } catch {
        // retain local cached messages when offline
      }
    };

    void loadTodayChat();
    return () => {
      cancelled = true;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [activeTenantId, chatReloadNonce]);

  // Fresh morning chat: re-check the IST date on resume and at IST midnight while open.
  useEffect(() => {
    const rollIfNewDay = (): void => {
      const today = istDateKey();
      if (today === chatDayRef.current) return;
      chatDayRef.current = today;
      resetToMorningState();
      setChatReloadNonce((n) => n + 1);
    };
    const subscription = AppState.addEventListener('change', (nextState) => {
      if (nextState === 'active') rollIfNewDay();
    });
    let midnightTimer: ReturnType<typeof setTimeout>;
    const scheduleMidnight = (): void => {
      midnightTimer = setTimeout(() => {
        rollIfNewDay();
        scheduleMidnight();
      }, msUntilNextIstMidnight() + 1000);
    };
    scheduleMidnight();
    return () => {
      subscription.remove();
      clearTimeout(midnightTimer);
    };
  }, []);

  useEffect(() => {
    if (!activeTenantId) {
      return;
    }
    void writeDailyChatCache(activeTenantId, {
      dayKey: chatDayRef.current,
      sessionId: activeSessionId,
      messages: filterWithinTwoDays(messages).map(toPersistedMessage),
      pendingCarryOver: carriedFlows.map(toPersistedMessage),
      pendingActions
    });
  }, [activeSessionId, activeTenantId, carriedFlows, messages, pendingActions]);

  const performClearChat = (): void => {
    resetToMorningState();
    void jeenuService
      .clearChat()
      .then((res) => applyChatHistory(res.history))
      .catch(() => setChatReloadNonce((n) => n + 1));
  };

  const performClearChatRef = useRef(performClearChat);
  performClearChatRef.current = performClearChat;
  const clearChatNonce = useSidebarStore((s) => s.clearChatNonce);
  const handledClearNonceRef = useRef(clearChatNonce);
  useEffect(() => {
    if (clearChatNonce === handledClearNonceRef.current) return;
    handledClearNonceRef.current = clearChatNonce;
    performClearChatRef.current();
  }, [clearChatNonce]);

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
    const { contentOffset, contentSize, layoutMeasurement } = event.nativeEvent;
    if (contentOffset.y <= 48 && hasMoreHistory && !loadingOlderRef.current) {
      void loadOlderMessages();
    }
    setShowScrollDown(
      contentSize.height - layoutMeasurement.height - contentOffset.y > SCROLL_ARROW_THRESHOLD
    );
  };

  const liveActivitiesQuery = useQuery({
    queryKey: ['activities-live', activeTenantId, 'all'],
    queryFn: () => activitiesService.getLiveActivities('all'),
    enabled: Boolean(activeTenantId),
    refetchInterval: 15000,
    staleTime: 10000
  });

  const tasksHubQuery = useQuery({
    queryKey: ['jeenu-tasks-hub', activeTenantId],
    queryFn: () => jeenuService.getTasksHub(),
    enabled: Boolean(activeTenantId),
    refetchInterval: 20000,
    staleTime: 8000
  });

  const subscriptionQuery = useQuery({
    queryKey: ['subscription', activeTenantId],
    queryFn: () => subscriptionService.getCurrentSubscription(),
    enabled: Boolean(activeTenantId),
    staleTime: 15000
  });

  const blueprintQuery = useQuery({
    queryKey: ['blueprint', activeTenantId],
    queryFn: () => workflowService.getBlueprint(),
    enabled: Boolean(activeTenantId),
    staleTime: 60000
  });

  const workflowsQuery = useQuery({
    queryKey: ['workflows', activeTenantId],
    queryFn: () => workflowService.listWorkflows(),
    enabled: Boolean(activeTenantId),
    refetchInterval: 60000,
    staleTime: 30000
  });

  const autopilotFeedQuery = useQuery({
    queryKey: ['autopilot-feed', activeTenantId],
    queryFn: () => autopilotService.getFeed(20),
    enabled: Boolean(activeTenantId),
    refetchInterval: 60000,
    staleTime: 30000
  });

  const blueprint = blueprintQuery.data ?? null;
  const workflows = workflowsQuery.data ?? [];

  useEffect(() => {
    setRevealDismissed(false);
    setRevealOpen(false);
  }, [activeTenantId]);

  useEffect(() => {
    if (blueprint?.revealPending && workflows.length > 0 && !revealDismissed) {
      setRevealOpen(true);
    }
  }, [blueprint?.revealPending, revealDismissed, workflows.length]);

  const closeReveal = (): void => {
    setRevealOpen(false);
    setRevealDismissed(true);
    void workflowService
      .acknowledgeBlueprint()
      .then(() => queryClient.invalidateQueries({ queryKey: ['blueprint', activeTenantId] }))
      .catch(() => {});
  };

  // Autopilot posts cards into the chat session server-side; pull them in when the feed shows new ones.
  const feedSignature = (autopilotFeedQuery.data ?? []).map((item) => item.id).join(',');
  useEffect(() => {
    if (!feedSignature || busy) return;
    const known = new Set<string>();
    for (const m of messages) {
      if (m.uiWidget?.type === 'AUTOPILOT_CARD') known.add(m.uiWidget.data.suggestionId);
      if (m.uiWidget?.type === 'GENERATIVE_UI' && m.uiWidget.data.suggestionId) {
        known.add(m.uiWidget.data.suggestionId);
      }
    }
    const hasUnseen = feedSignature.split(',').some((id) => !known.has(id));
    if (!hasUnseen) return;
    let cancelled = false;
    void jeenuService
      .getHistory({ limit: 20 })
      .then((res) => {
        if (cancelled) return;
        setMessages((prev) => {
          const existing = new Set(prev.map((p) => p.id));
          const incoming: ChatMessage[] = res.messages
            .filter((m) => !existing.has(m.id))
            .map((m) => ({
              id: m.id,
              role: m.role,
              text: m.text,
              uiWidget: m.uiWidget ?? null,
              createdAt: m.createdAt
            }));
          if (incoming.length === 0) return prev;
          return [...prev, ...incoming].sort(
            (a, b) => Date.parse(a.createdAt ?? '') - Date.parse(b.createdAt ?? '')
          );
        });
        if (!activeSessionId) setActiveSessionId(res.sessionId);
      })
      .catch(() => {});
    return () => {
      cancelled = true;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [feedSignature]);

  const setAutopilotCardStatus = (suggestionId: string, status: AutopilotCardStatus): void => {
    setMessages((prev) =>
      prev.map((m) =>
        m.uiWidget?.type === 'AUTOPILOT_CARD' && m.uiWidget.data.suggestionId === suggestionId
          ? { ...m, uiWidget: { ...m.uiWidget, data: { ...m.uiWidget.data, status } } }
          : m
      )
    );
  };

  const handleOpenWorkflow = (workflow: WorkflowListItem): void => {
    setAutomationsSheetOpen(false);
    navigation.navigate('WorkflowDetail', { workflowId: workflow.id, name: workflow.name });
  };

  const handleChecklistItem = (item: BlueprintChecklistItem): void => {
    setAutomationsSheetOpen(false);
    if (item.action === 'ADD_UPI') {
      navigation.navigate('BusinessProfile');
      return;
    }
    navigation.navigate('Apps', { focusAppKey: item.appKey, autoConnect: true, searchTrigger: Date.now() });
  };

  const handleAutopilotAction = async (
    suggestionId: string,
    action: AutopilotCardAction
  ): Promise<void> => {
    switch (action.type) {
      case 'CALL':
        if (action.phone) void Linking.openURL(`tel:${action.phone}`).catch(() => {});
        void autopilotService.act(suggestionId, 'DONE').then(() => setAutopilotCardStatus(suggestionId, 'DONE')).catch(() => {});
        return;
      case 'OPEN_LEAD':
        if (action.leadId) navigation.navigate('LeadDetail', { leadId: action.leadId });
        return;
      case 'OPEN_SCREEN':
        if (action.screen === 'Leads') {
          navigation.navigate('MainTabs', { screen: 'CustomersTab', params: { segment: 'leads' } });
        } else if (action.screen === 'Money') {
          navigation.navigate('MainTabs', { screen: 'MoneyTab', params: { segment: 'recovery' } });
        } else {
          navigation.navigate('Apps');
        }
        return;
      case 'CHAT':
        if (action.prompt) void sendChatMessage(action.prompt);
        return;
      default:
        break;
    }

    const userAction = action.type === 'APPROVE' ? 'APPROVE' : action.type === 'SNOOZE' ? 'SNOOZE' : 'DISMISS';
    setAutopilotBusy({ suggestionId, actionId: action.id });
    try {
      const result = await autopilotService.act(suggestionId, userAction);
      setAutopilotCardStatus(suggestionId, result.status as AutopilotCardStatus);
      if (userAction === 'APPROVE') {
        invalidateDashboard();
        void queryClient.invalidateQueries({ queryKey: ['workflows', activeTenantId] });
      }
      void queryClient.invalidateQueries({ queryKey: ['autopilot-feed', activeTenantId] });
    } catch {
      // card stays actionable; the user can retry
    } finally {
      setAutopilotBusy(null);
    }
  };

  const notificationMovements = liveActivitiesQuery.data?.movements ?? [];
  const waitingChatsCount = liveActivitiesQuery.data?.pipeline.waitingChatsCount ?? 0;
  const pendingDuesCount = liveActivitiesQuery.data?.pipeline.dueInvoicesCount ?? 0;
  const pendingApprovals = tasksHubQuery.data?.pendingApprovals ?? [];
  const hasNotificationDot =
    notificationMovements.length > 0 ||
    waitingChatsCount > 0 ||
    pendingDuesCount > 0 ||
    pendingApprovals.length > 0;

  const handleNotificationMovement = (target: ActivityMovementTarget): void => {
    setNotificationsSheetOpen(false);
    switch (target.kind) {
      case 'lead':
        navigation.navigate('LeadDetail', { leadId: target.leadId });
        break;
      case 'chat':
        navigation.navigate('ChatDetail', {
          conversationId: target.conversationId,
          contactName: target.contactName,
          contactPhone: target.contactPhone,
          leadStatus: target.leadStatus
        });
        break;
      case 'invoice':
        navigation.navigate('InvoiceDetail', { invoiceId: target.invoiceId });
        break;
    }
  };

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

  const sendChatMessage = async (
    text: string,
    attachments?: JeenuChatAttachment[]
  ): Promise<void> => {
    const trimmed = text.trim();
    const safeAttachments = (attachments ?? []).filter(
      (item) => Boolean(item.data?.trim() || item.url?.trim()) && Boolean(item.mimeType)
    );
    const hasAttachments = safeAttachments.length > 0;
    if ((!trimmed && !hasAttachments) || busy) {
      return;
    }

    const attachmentLabel = hasAttachments
      ? `[Attached: ${safeAttachments
          .map((item, index) => item.name?.trim() || `file-${index + 1}`)
          .join(', ')}]`
      : '';
    const displayText = [attachmentLabel, trimmed].filter(Boolean).join('\n');
    // Never send the UI label as the only model message — keep a real prompt when empty.
    const requestMessage =
      trimmed ||
      (hasAttachments
        ? 'Please review the attached file(s) and help me with the details.'
        : '');

    const recentHistory = messages.slice(-8).map((entry) => ({
      role: entry.role,
      text: entry.text
    }));

    const chatPayload = {
      message: requestMessage,
      sessionId: activeSessionId ?? undefined,
      history: recentHistory,
      ...(hasAttachments ? { attachments: safeAttachments } : {})
    };

    appendMessages({
      id: `u-${Date.now()}-${Math.random()}`,
      role: 'user',
      text: displayText
    });
    setBusy(true);

    const assistantId = `a-${Date.now()}-${Math.random()}`;
    let streamed = false;
    let streamStatus = '';

    const applyChatResponse = (response: {
      sessionId?: string;
      assistantName?: string | null;
      invalidateScreens?: InvalidateScreenTarget[];
      intent?: string;
      replyText: string;
      uiWidget?: JeenuUiWidget | null;
    }): void => {
      if (response.sessionId) {
        setActiveSessionId(response.sessionId);
      }
      syncActiveAssistantName(response.assistantName);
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
      if (streamed) {
        setMessages((prev) =>
          prev.map((m) =>
            m.id === assistantId
              ? {
                  ...m,
                  text: response.replyText,
                  uiWidget: response.uiWidget ?? null,
                  isLiveSessionMessage: true
                }
              : m
          )
        );
        scrollToEnd();
      } else {
        upsertAssistantReply(response.replyText, response.uiWidget ?? null);
      }
    };

    try {
      try {
        const response = await jeenuService.chatStream(chatPayload, {
          onMeta: (meta) => {
            if (meta.sessionId) {
              setActiveSessionId(meta.sessionId);
            }
            syncActiveAssistantName(meta.assistantName);
          },
          onStatus: (status) => {
            if (!streamed) {
              streamed = true;
              streamStatus = status;
              appendMessages({
                id: assistantId,
                role: 'assistant',
                text: status,
                uiWidget: null,
                isLiveSessionMessage: true
              });
              return;
            }
            const previousStatus = streamStatus;
            streamStatus = status;
            // Only swap placeholder status text — never clobber streamed tokens.
            if (previousStatus) {
              setMessages((prev) =>
                prev.map((m) =>
                  m.id === assistantId && m.text === previousStatus
                    ? { ...m, text: status }
                    : m
                )
              );
            }
          },
          onTextDelta: (delta) => {
            if (!delta) {
              return;
            }
            if (!streamed) {
              streamed = true;
              streamStatus = '';
              appendMessages({
                id: assistantId,
                role: 'assistant',
                text: delta,
                uiWidget: null,
                isLiveSessionMessage: true
              });
              return;
            }
            setMessages((prev) =>
              prev.map((m) => {
                if (m.id !== assistantId) {
                  return m;
                }
                const base =
                  streamStatus && m.text === streamStatus ? '' : m.text;
                streamStatus = '';
                return { ...m, text: `${base}${delta}` };
              })
            );
            scrollToEnd();
          }
        });
        applyChatResponse(response);
      } catch {
        // Fall back to classic non-stream chat if SSE fails (proxy, RN body, etc.).
        if (streamed) {
          setMessages((prev) => prev.filter((m) => m.id !== assistantId));
          streamed = false;
        }
        const response = await jeenuService.chat(chatPayload);
        applyChatResponse(response);
      }
    } catch (error) {
      const msg = error instanceof Error ? error.message : 'Something went wrong';
      if (streamed) {
        setMessages((prev) =>
          prev.map((m) => (m.id === assistantId ? { ...m, text: msg, uiWidget: null } : m))
        );
      } else {
        appendMessages({
          id: `a-${Date.now()}-${Math.random()}`,
          role: 'assistant',
          text: msg,
          uiWidget: null
        });
      }
    } finally {
      setBusy(false);
    }
  };

  const handleSendText = (
    text: string,
    attachments?: JeenuChatAttachment[]
  ): void => {
    void sendChatMessage(text, attachments);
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
        syncActiveAssistantName(chatResponse.assistantName);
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
    // Earlier days' unfinished cards come first so answers given today still resolve them.
    const visibleIds = new Set(messages.map((m) => m.id));
    const timeline = [...carriedFlows.filter((c) => !visibleIds.has(c.id)), ...messages];

    for (let i = 0; i < timeline.length; i += 1) {
      const msg = timeline[i]!;
      if (msg.role !== 'assistant' || !msg.uiWidget) {
        continue;
      }

      if (msg.uiWidget.type === 'GUIDED_QUESTIONS') {
        const wfKey = (msg.uiWidget.data.workflowKey ?? '').trim();
        let isAnswered = false;
        for (let j = i + 1; j < timeline.length; j += 1) {
          const nextMsg = timeline[j]!;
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
      } else if (msg.uiWidget.type === 'AUTOPILOT_CARD') {
        const card = msg.uiWidget.data;
        if (card.tier === 'APPROVAL' && card.status === 'NEW' && !dismissedSet.has(msg.id)) {
          pending.push({
            id: msg.id,
            messageId: msg.id,
            kind: 'AUTOPILOT',
            title: card.title,
            subtitle: `${assistantName} Autopilot · Waiting for your OK`,
            statusLabel: 'Approval Needed'
          });
        }
      }
    }

    const referencedActionIds = new Set(
      timeline.map((m) => widgetPendingActionId(m.uiWidget)).filter((id): id is string => Boolean(id))
    );
    for (const action of pendingActions) {
      const flowId = `pending-action-${action.id}`;
      if (referencedActionIds.has(action.id) || approvedSet.has(action.id) || dismissedSet.has(flowId)) {
        continue;
      }
      pending.push({
        id: flowId,
        messageId: '',
        kind: 'PENDING_ACTION',
        title: action.title,
        subtitle: `${formatAppKey(action.appKey)} · Waiting for your OK`,
        statusLabel: 'Approval Needed'
      });
    }

    return {
      pendingFlows: pending,
      answeredGuidedIds: answered
    };
  }, [approvedActionIds, assistantName, carriedFlows, dismissedFlowIds, messages, pendingActions]);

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
    if (flow.kind === 'PENDING_ACTION') {
      navigation.navigate('AiTasksHub');
      return;
    }

    // A card from an earlier day is brought back into today's chat only when the user resumes it.
    const carried = carriedFlows.find((c) => c.id === flow.messageId);
    if (carried && !messages.some((m) => m.id === carried.id)) {
      setCarriedFlows((prev) => prev.filter((c) => c.id !== carried.id));
      setMessages((prev) => [
        ...prev,
        { ...carried, isLiveSessionMessage: flow.kind === 'GUIDED_QUESTIONS' }
      ]);
      scrollToEnd();
      return;
    }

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

  const isEmptyLanding = headerTab === 'ai' && messages.length === 0;
  const todaysLeadsBadge = Math.max(waitingChatsCount, 0) || undefined;

  const coreLoopQuickActions = useMemo<ComposerQuickAction[]>(
    () => [
      {
        key: 'launch_meta_ad',
        label: 'Launch Meta Ad',
        variant: 'primary',
        iconKind: 'rocket',
        accentColor: '#818CF8',
        onPress: () =>
          void sendChatMessage('Help me launch a Meta Ad campaign to get leads')
      },
      {
        key: 'todays_hot_leads',
        label: "Today's Leads",
        iconKind: 'flame',
        accentColor: '#F97316',
        badgeCount: todaysLeadsBadge,
        onPress: () =>
          void sendChatMessage("Show today's hot and qualified leads")
      },
      {
        key: 'test_ai_call',
        label: 'Test AI Call',
        iconKind: 'phone',
        accentColor: '#22C55E',
        onPress: () =>
          void sendChatMessage('Help me place a test AI voice call to a lead')
      },
      {
        key: 'business_report',
        label: 'Business Report',
        iconKind: 'chart',
        accentColor: '#22D3EE',
        onPress: () =>
          void sendChatMessage("Show today's business briefing and sales report")
      },
      ...(blueprint?.quickActions ?? [])
        .filter((qa) => qa.label && qa.prompt)
        .slice(0, 2)
        .map<ComposerQuickAction>((qa, index) => ({
          key: `blueprint_${qa.key ?? index}`,
          label: qa.label,
          iconKind: 'spark',
          accentColor: '#60A5FA',
          onPress: () => void sendChatMessage(qa.prompt ?? qa.label)
        }))
    ],
    [activeSessionId, blueprint?.quickActions, busy, todaysLeadsBadge]
  );

  return (
    <SafeAreaView
      edges={['top', 'left', 'right']}
      style={[styles.container, { backgroundColor: colors.canvas }]}
    >
      <ChatHeader
        activeTab={headerTab}
        onSelectTab={setHeaderTab}
        onPressMenu={openSidebar}
        landing={isEmptyLanding}
        onPressTasksHub={() => {
          if (pendingFlows.length > 0) {
            setPendingFlowsSheetOpen(true);
          } else {
            navigation.navigate('AiTasksHub');
          }
        }}
        pendingFlowsCount={pendingFlows.length}
        onPressNotifications={() => setNotificationsSheetOpen(true)}
        onPressSettings={() => navigation.navigate('ProfileSettings')}
        hasNotificationDot={hasNotificationDot}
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
              <ChatJWallpaper landing={isEmptyLanding} />
              <ScrollView
                ref={scrollRef}
                style={styles.flexOne}
                contentContainerStyle={
                  messages.length === 0
                    ? [
                        styles.emptyScrollContent,
                        isEmptyLanding ? styles.emptyLandingScrollContent : null
                      ]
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
                  <>
                  {blueprint || workflows.length > 0 ? (
                    <View style={styles.automationsEmptyWrap}>
                      <AutomationsPanel
                        blueprint={blueprint}
                        workflows={workflows}
                        layout="horizontal"
                        landing
                        onOpenWorkflow={handleOpenWorkflow}
                        onChecklistItem={handleChecklistItem}
                        onSeeAll={() => setAutomationsSheetOpen(true)}
                      />
                    </View>
                  ) : null}
                  <ChatEmptyState
                    ownerName={firstName}
                    businessName={businessName}
                    simpleMode={simpleMode}
                    disabled={busy}
                    landing
                    onPressVoiceBill={() => setTriggerVoiceNonce((n) => n + 1)}
                    onPressQuickPrompt={(prompt) => void sendChatMessage(prompt)}
                  />
                  </>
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

                    {messages.some((m) => m.role === 'user') ? null : (
                      <ChatEmptyState compact ownerName={firstName} businessName={businessName} />
                    )}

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
                      ) : msg.uiWidget?.type === 'AUTOPILOT_CARD' ? (
                        <View
                          key={msg.id}
                          onLayout={(e) => {
                            messageYMapRef.current[msg.id] = e.nativeEvent.layout.y;
                          }}
                          style={styles.standaloneCardWrap}
                        >
                          <AutopilotCard
                            data={msg.uiWidget.data}
                            busyActionId={
                              autopilotBusy?.suggestionId === msg.uiWidget.data.suggestionId
                                ? autopilotBusy.actionId
                                : null
                            }
                            onAction={(action) => {
                              if (msg.uiWidget?.type === 'AUTOPILOT_CARD') {
                                void handleAutopilotAction(msg.uiWidget.data.suggestionId, action);
                              }
                            }}
                          />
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
                                {assistantName}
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

                    {/* Kept mounted (collapsed and paused) so the 3D bot appears instantly when thinking starts. */}
                    <View
                      style={busy ? styles.busyRow : styles.busyRowHidden}
                      pointerEvents="none"
                      accessibilityElementsHidden={!busy}
                      importantForAccessibility={busy ? 'auto' : 'no-hide-descendants'}
                    >
                        <DancingBot mode="think" height={96} width={96} paused={!busy} />
                        <View
                          style={[
                            styles.busyBubble,
                            {
                              backgroundColor: colors.surface,
                              borderColor: colors.border
                            }
                          ]}
                        >
                          <Text
                            style={[
                              styles.busyText,
                              { fontSize: rf(13), color: colors.textSecondary }
                            ]}
                          >
                            {assistantName} is thinking...
                          </Text>
                        </View>
                    </View>
                  </>
                )}
              </ScrollView>

              {messages.length > 0 && showScrollDown ? (
                <TouchableOpacity
                  activeOpacity={0.8}
                  onPress={() => {
                    lightTap();
                    scrollRef.current?.scrollToEnd({ animated: true });
                  }}
                  style={[
                    styles.scrollArrowBtn,
                    { backgroundColor: colors.surface, borderColor: colors.border }
                  ]}
                  accessibilityRole="button"
                  accessibilityLabel="Scroll to latest message"
                >
                  <ArrowDown size={18} strokeWidth={2.2} color={colors.textPrimary} />
                </TouchableOpacity>
              ) : null}
            </View>

        {pendingFlows.length > 0 ? (
          <View style={styles.pendingPillRow} pointerEvents="box-none">
            <TouchableOpacity
              activeOpacity={0.82}
              onPress={() => {
                lightTap();
                setPendingFlowsSheetOpen(true);
              }}
              style={[
                styles.pendingPill,
                {
                  backgroundColor: isDark ? '#451A03' : '#FFFBEB',
                  borderColor: isDark ? '#92400E' : '#FDE68A'
                }
              ]}
              accessibilityRole="button"
              accessibilityLabel={`${pendingFlows.length} pending flows. Tap to resume`}
            >
              <View style={styles.pendingPillDot} />
              <Text
                numberOfLines={1}
                style={[styles.pendingPillText, { fontSize: rf(12), color: isDark ? '#FCD34D' : '#B45309' }]}
              >
                {pendingFlows.length} pending {pendingFlows.length === 1 ? 'flow' : 'flows'} · Tap to resume
              </Text>
            </TouchableOpacity>
          </View>
        ) : null}

        <ChatComposer
          onSendText={handleSendText}
          onVoiceAudioReady={(audio) => void handleVoiceAudioReady(audio)}
          onPressAttach={() => setAttachSheetOpen(true)}
          quickActions={isEmptyLanding ? undefined : coreLoopQuickActions}
          triggerVoiceNonce={triggerVoiceNonce}
          busy={busy}
          landing={isEmptyLanding}
          placeholder={
            isEmptyLanding ? 'Ask about leads, ads, or calls...' : 'Ask anything'
          }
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

      <NotificationsSheet
        visible={notificationsSheetOpen}
        onClose={() => setNotificationsSheetOpen(false)}
        loading={
          (liveActivitiesQuery.isLoading && !liveActivitiesQuery.data) ||
          (tasksHubQuery.isLoading && !tasksHubQuery.data)
        }
        movements={notificationMovements}
        pendingApprovals={pendingApprovals}
        waitingChatsCount={waitingChatsCount}
        dueInvoicesCount={pendingDuesCount}
        onPressMovement={handleNotificationMovement}
        onPressWaitingChats={() => {
          setNotificationsSheetOpen(false);
          navigation.navigate('MainTabs', {
            screen: 'CustomersTab',
            params: { segment: 'inbox' }
          });
        }}
        onPressDues={() => {
          setNotificationsSheetOpen(false);
          navigation.navigate('MainTabs', {
            screen: 'MoneyTab',
            params: { segment: 'recovery' }
          });
        }}
        onPressApproval={() => {
          setNotificationsSheetOpen(false);
          navigation.navigate('AiTasksHub');
        }}
        onOpenLiveActivities={() => {
          setNotificationsSheetOpen(false);
          navigation.navigate('ActivitiesTab');
        }}
      />

      <ModalSheet
        visible={pendingFlowsSheetOpen}
        title="Pending Flows"
        onClose={() => setPendingFlowsSheetOpen(false)}
      >
        <View style={styles.pendingSheetList}>
          {pendingFlows.map((flow) => {
            const isApproval = flow.kind !== 'GUIDED_QUESTIONS';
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
          <TouchableOpacity
            activeOpacity={0.8}
            onPress={() => {
              lightTap();
              setPendingFlowsSheetOpen(false);
              navigation.navigate('AiTasksHub');
            }}
            style={[
              styles.pendingHubFooterBtn,
              { borderColor: colors.border, backgroundColor: colors.surface }
            ]}
            accessibilityRole="button"
          >
            <Text style={[styles.pendingHubFooterText, { fontSize: rf(13), color: DESIGN_TOKENS.primary }]}>
              Open Full Tasks &amp; Schedules Hub
            </Text>
          </TouchableOpacity>
        </View>
      </ModalSheet>

      <ModalSheet
        visible={automationsSheetOpen}
        title="Your Automations"
        onClose={() => setAutomationsSheetOpen(false)}
      >
        <AutomationsPanel
          blueprint={blueprint}
          workflows={workflows}
          layout="vertical"
          onOpenWorkflow={handleOpenWorkflow}
          onChecklistItem={handleChecklistItem}
        />
      </ModalSheet>

      {blueprint ? (
        <BlueprintRevealSheet
          visible={revealOpen}
          blueprint={blueprint}
          workflows={workflows}
          businessName={activeTenant?.businessName}
          onClose={closeReveal}
          onConnect={(item) => {
            closeReveal();
            handleChecklistItem(item);
          }}
        />
      ) : null}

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
  pendingPillRow: {
    alignItems: 'center',
    paddingHorizontal: 14,
    paddingBottom: 6
  },
  pendingPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 7,
    maxWidth: '100%',
    borderWidth: 1,
    borderRadius: 999,
    paddingHorizontal: 12,
    paddingVertical: 6
  },
  pendingPillDot: {
    width: 7,
    height: 7,
    borderRadius: 3.5,
    backgroundColor: '#D97706'
  },
  pendingPillText: {
    fontFamily: FONT_FAMILY.semibold
  },
  automationsEmptyWrap: {
    paddingHorizontal: 14,
    paddingTop: 10,
    paddingBottom: 6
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
  emptyLandingScrollContent: {
    justifyContent: 'flex-start',
    paddingHorizontal: 0,
    paddingTop: 4,
    paddingBottom: 24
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
  scrollArrowBtn: {
    position: 'absolute',
    right: 14,
    bottom: 12,
    width: 38,
    height: 38,
    borderRadius: 19,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
    shadowColor: '#000000',
    shadowOpacity: 0.25,
    shadowRadius: 6,
    shadowOffset: { width: 0, height: 2 },
    elevation: 4
  },
  busyRowHidden: {
    flexDirection: 'row',
    height: 0,
    opacity: 0,
    overflow: 'hidden'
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
  pendingSheetList: {
    gap: 10
  },
  pendingHubFooterBtn: {
    marginTop: 4,
    borderRadius: 12,
    borderWidth: 1,
    paddingVertical: 11,
    alignItems: 'center',
    justifyContent: 'center'
  },
  pendingHubFooterText: {
    fontFamily: FONT_FAMILY.bold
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
