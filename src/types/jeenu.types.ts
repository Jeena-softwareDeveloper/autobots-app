import type { VoiceParseDraft } from './billing.types';
import type { IntegrationAuthType } from './integrations.types';
import type { Lead } from './lead.types';
import type { RecoveryDueItem } from './recovery.types';
import type { DashboardSummary } from './tenant.types';
import type { AutopilotCardData } from './workflow.types';

export type JeenuIntent =
  | 'GENERAL_CHAT'
  | 'SHOW_DASHBOARD'
  | 'DRAFT_INVOICE'
  | 'OVERDUE_DUES'
  | 'HOT_LEADS'
  | 'DISCOVER_LEADS'
  | 'CAPTURE_LEAD'
  | 'CREATE_META_AD'
  | 'LIST_META_ADS'
  | 'ACTION_EXECUTION'
  | 'AUTOMATION_RULE'
  | 'CONNECT_APP'
  | 'ACTION_IDEAS'
  | 'ASK_QUESTIONS'
  | 'UPDATE_SKILL'
  | 'GENERATIVE_UI';

export interface MetaAdCampaignResult {
  mode: 'CREATED' | 'NEEDS_CONNECTION' | 'ERROR';
  connected: boolean;
  adAccountId: string | null;
  adAccountName: string | null;
  currency: string;
  campaignId: string | null;
  adSetId: string | null;
  adId: string | null;
  status: 'PAUSED' | 'ACTIVE' | 'DRAFT';
  adsManagerUrl: string | null;
  draft: {
    campaignName: string;
    objective: string;
    dailyBudgetInr: number;
    city: string;
    targetAudience: string;
    audienceSegments?: string[];
    ageMin?: number;
    ageMax?: number;
    gender?: 'ALL' | 'MALE' | 'FEMALE';
    callToActionType?: 'CALL_NOW' | 'WHATSAPP_MESSAGE' | 'LEARN_MORE' | 'SIGN_UP';
    ctaPhoneNumber?: string | null;
    startDate?: string;
    endDate?: string | null;
    mediaType?: 'NONE' | 'IMAGE' | 'VIDEO';
    mediaLabel?: string | null;
    headline: string;
    primaryText: string;
    destinationUrl: string;
  };
  note: string | null;
}

export interface UploadedTenantFile {
  fileId: string;
  url: string;
  mimeType: string;
  fileName: string;
  extension: string;
  mediaType: 'IMAGE' | 'VIDEO' | 'DOCUMENT';
  sizeBytes: number;
}

export interface JeenuChatHistoryMessage {
  role: 'user' | 'assistant';
  text: string;
}

export interface JeenuChatAttachment {
  /** Remote HTTPS URL the model can fetch. */
  url?: string;
  /** Raw or data-URL base64 payload for image/* or application/pdf. */
  data?: string;
  mimeType: string;
  name?: string;
}

export interface JeenuChatPayload {
  message: string;
  sessionId?: string;
  history?: JeenuChatHistoryMessage[];
  attachments?: JeenuChatAttachment[];
}

export interface ConnectAppAlternative {
  appKey: string;
  displayName: string;
  description: string;
  category?: string;
  authType: IntegrationAuthType;
  hasPlatformCredentials: boolean;
  connected?: boolean;
}

export type JeenuUiWidget =
  | {
      type: 'DASHBOARD_SUMMARY';
      data: {
        summary: DashboardSummary | null;
        leadsTodayCount: number;
        billedTodayPaise: string;
        overdueTotalPaise: string;
        overdueCount: number;
        collectedTodayPaise: string;
        metaConnected: boolean;
        whatsappConnected: boolean;
        upiConnected: boolean;
      };
    }
  | {
      type: 'INVOICE_DRAFT';
      data: {
        draft: VoiceParseDraft;
      };
    }
  | {
      type: 'OVERDUE_DUES';
      data: {
        dues: RecoveryDueItem[];
        overdueTotalPaise: string;
        overdueCount: number;
      };
    }
  | {
      type: 'HOT_LEADS';
      data: {
        leads: Lead[];
        filterLabel: string;
      };
    }
  | {
      type: 'META_AD_CAMPAIGN';
      data: {
        result: MetaAdCampaignResult;
        pendingActionId?: string | null;
        previewType?: string;
      };
    }
  | {
      type: 'META_AD_PREVIEW';
      data: {
        result?: MetaAdCampaignResult;
        pendingActionId?: string | null;
        headline?: string;
        primaryText?: string;
        city?: string;
        dailyBudgetInr?: number;
        targetAudience?: string;
      };
    }
  | {
      type: 'ACTION_PREVIEW';
      data: {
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
      };
    }
  | {
      type: 'SOCIAL_POST_PREVIEW';
      data: {
        pendingActionId?: string | null;
        appKey?: string;
        displayName?: string;
        actionKey?: string;
        actionName?: string;
        payload?: Record<string, unknown>;
      };
    }
  | {
      type: 'CONNECT_APP';
      data: {
        appKey: string;
        displayName: string;
        description: string;
        authType: IntegrationAuthType;
        hasPlatformCredentials: boolean;
        requestedGoal: string | null;
        searchQuery?: string | null;
        alternatives?: ConnectAppAlternative[];
        connectEndpoint: string;
        redirectPath?: string | null;
      };
    }
  | {
      type: 'ACTION_IDEAS';
      data: {
        topic: string;
        ideas: Array<{
          title: string;
          impact: string;
          steps: string[];
          appRequired?: string | null;
          promptToExecute: string;
        }>;
      };
    }
  | {
      type: 'TASK_MENU';
      data: {
        tasks: Array<{
          key: string;
          title: string;
          subtitle: string;
          prompt: string;
          icon?: 'receipt' | 'wallet' | 'users' | 'chart' | 'rocket' | 'sparkles';
        }>;
        footerHint?: string;
      };
    }
  | {
      type: 'GUIDED_QUESTIONS';
      data: GuidedQuestionsWidgetData;
    }
  | {
      type: 'GENERATIVE_UI';
      data: GenerativeUiWidgetData;
    }
  | {
      type: 'AUTOPILOT_CARD';
      data: AutopilotCardData;
    };

export type InvalidateScreenTarget = 'LIVE_ACTIVITIES' | 'MONEY' | 'LEADS' | 'TASKS_HUB';

export type GenerativeUiBlock =
  | {
      kind: 'metrics';
      items: Array<{
        label: string;
        value: string;
        delta?: string;
        tone?: 'default' | 'success' | 'warning';
      }>;
    }
  | {
      kind: 'bars';
      items: Array<{
        label: string;
        value: number;
        displayValue: string;
      }>;
    }
  | {
      kind: 'rows';
      items: Array<{
        id: string;
        icon?: 'sparkles' | 'chart' | 'users' | 'wallet' | 'receipt' | 'rocket' | 'alert' | 'bell';
        title: string;
        subtitle?: string;
        badge?: string;
        tone?: 'default' | 'success' | 'warning';
        actionLabel?: string;
        actionPrompt?: string;
        liveAction?: {
          actionKey: string;
          inputs?: Record<string, unknown>;
        };
      }>;
    }
  | {
      kind: 'callout';
      text: string;
      tone?: 'info' | 'success' | 'warning';
      actionLabel?: string;
      actionPrompt?: string;
    }
  | {
      kind: 'actions';
      buttons: Array<{
        label: string;
        prompt: string;
        primary?: boolean;
      }>;
    };

export interface GenerativeUiWidgetData {
  surfaceId: string;
  /** Set when autopilot posted this card as a live app update. */
  suggestionId?: string;
  title: string;
  subtitle?: string;
  blocks: GenerativeUiBlock[];
}

export type GenerativeUiRow = Extract<GenerativeUiBlock, { kind: 'rows' }>['items'][number];

export interface GuidedQuestionOption {
  label: string;
  value: string;
}

export interface GuidedQuestionItem {
  id: string;
  label: string;
  type: 'choice' | 'multi_choice' | 'text' | 'number' | 'date' | 'media';
  required?: boolean;
  placeholder?: string;
  helperText?: string;
  accept?: 'image' | 'video' | 'any';
  defaultValue?: string;
  allowCustom?: boolean;
  options?: GuidedQuestionOption[];
}

export interface GuidedQuestionsWidgetData {
  workflowKey: string;
  title: string;
  subtitle?: string;
  submitLabel?: string;
  questions: GuidedQuestionItem[];
}

export interface JeenuApprovePayload {
  pendingActionId: string;
  decision?: 'APPROVE' | 'REJECT';
}

export interface JeenuApproveResult {
  executed: boolean;
  status: 'EXECUTED' | 'REJECTED';
  result?: Record<string, unknown>;
  invalidateScreens?: InvalidateScreenTarget[];
}

export interface JeenuChatResult {
  sessionId?: string;
  userMessageId?: string;
  assistantMessageId?: string;
  replyText: string;
  intent: JeenuIntent;
  uiWidget: JeenuUiWidget | null;
  invalidateScreens?: InvalidateScreenTarget[];
  /** Current assistant name (null until named); changes when the owner renames it in chat. */
  assistantName?: string | null;
}

export interface JeenuTasksHubPendingApproval {
  id: string;
  appKey: string;
  displayName: string;
  logoUrl?: string | null;
  actionKey: string;
  actionName: string;
  summaryTitle?: string;
  inputs: Record<string, unknown>;
  createdAt: string;
}

export interface JeenuTasksHubMonitor {
  id: string;
  name: string;
  triggerAppKey: string;
  triggerKey: string;
  actionAppKey: string;
  actionKey: string;
  isActive: boolean;
  runCount: number;
  lastTriggeredAt: string | null;
  lastError: string | null;
  updatedAt: string;
}

export interface JeenuTasksHubExecution {
  id: string;
  appKey: string;
  displayName: string;
  logoUrl?: string | null;
  actionKey: string;
  actionName: string;
  status: string;
  resourceId: string | null;
  externalUrl: string | null;
  summary?: string;
  timestamp: string;
}

export interface JeenuTasksHubResult {
  pendingApprovals: JeenuTasksHubPendingApproval[];
  scheduledMonitors: JeenuTasksHubMonitor[];
  recentExecutions: JeenuTasksHubExecution[];
}

export interface JeenuChatSessionSummary {
  id: string;
  title: string;
  messageCount: number;
  lastMessagePreview: string;
  archived?: boolean;
  updatedAt: string;
  createdAt: string;
}

export interface JeenuPendingAction {
  id: string;
  appKey: string;
  actionKey: string;
  previewType: string;
  title: string;
  createdAt: string;
}

export interface JeenuPersistedMessage {
  id: string;
  role: 'user' | 'assistant';
  text: string;
  intent?: string | null;
  uiWidget: JeenuUiWidget | null;
  createdAt: string;
}

export interface JeenuChatHistoryResult {
  sessionId: string | null;
  assistantName?: string | null;
  sessions: JeenuChatSessionSummary[];
  messages: JeenuPersistedMessage[];
  hasMore: boolean;
  nextCursor: string | null;
  /** IST calendar date (YYYY-MM-DD) the visible chat belongs to. */
  dayKey?: string;
  rolledOverSessions?: number;
  /** Unfinished cards from earlier days; shown only in Pending Flows, never as bubbles. */
  pendingCarryOver?: JeenuPersistedMessage[];
  pendingActions?: JeenuPendingAction[];
}

export interface JeenuClearChatResult {
  archivedSessions: number;
  history: JeenuChatHistoryResult;
}

export interface JeenuRecordHistoryPayload {
  sessionId?: string;
  messages: Array<{
    role: 'user' | 'assistant';
    text: string;
    intent?: string;
    uiWidget?: JeenuUiWidget | null;
  }>;
}

export interface JeenuQuickAction {
  key: string;
  label: string;
  prompt: string;
  iconKind: 'ads' | 'dot' | 'spark';
}

export interface JeenuQuickActionsResult {
  businessName: string;
  actions: JeenuQuickAction[];
}
