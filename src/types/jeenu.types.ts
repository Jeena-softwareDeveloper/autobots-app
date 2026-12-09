import type { VoiceParseDraft } from './billing.types';
import type { IntegrationAuthType } from './integrations.types';
import type { Lead } from './lead.types';
import type { RecoveryDueItem } from './recovery.types';
import type { DashboardSummary } from './tenant.types';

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
  | 'UPDATE_SKILL';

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

export interface JeenuChatPayload {
  message: string;
  sessionId?: string;
  history?: JeenuChatHistoryMessage[];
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
    };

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
}

export interface JeenuChatResult {
  sessionId?: string;
  userMessageId?: string;
  assistantMessageId?: string;
  replyText: string;
  intent: JeenuIntent;
  uiWidget: JeenuUiWidget | null;
}

export interface JeenuChatSessionSummary {
  id: string;
  title: string;
  messageCount: number;
  lastMessagePreview: string;
  updatedAt: string;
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
  sessions: JeenuChatSessionSummary[];
  messages: JeenuPersistedMessage[];
  hasMore: boolean;
  nextCursor: string | null;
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
