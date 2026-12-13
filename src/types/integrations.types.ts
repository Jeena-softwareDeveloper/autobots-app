import type { GenerativeUiBlock } from './jeenu.types';

export type IntegrationCategory =
  | 'MARKETING'
  | 'COMMUNICATION'
  | 'PRODUCTIVITY'
  | 'COMMERCE'
  | 'CRM';

export type IntegrationAuthType = 'OAUTH2' | 'API_KEY' | 'SECRET_TEXT' | 'CUSTOM';

export interface IntegrationCredentialField {
  key: string;
  label: string;
  required: boolean;
  secret?: boolean;
  placeholder?: string;
}

export interface IntegrationActionSummary {
  key: string;
  name: string;
  description: string;
  requiresApproval: boolean;
}

export interface IntegrationCatalogItem {
  appKey: string;
  displayName: string;
  description: string;
  logoUrl?: string | null;
  category: IntegrationCategory;
  authType: IntegrationAuthType;
  isEnabled: boolean;
  hasPlatformCredentials: boolean;
  isSuggested?: boolean;
  suggestionRank?: number | null;
  /** First-class piece in the server registry (the v1 growth stack). */
  isCore?: boolean;
  tagline?: string | null;
  /** Can be switched on with platform-managed keys via `/auto-create`. */
  supportsAutoCreate?: boolean;
  connected: boolean;
  skillEnabled?: boolean;
  externalAccountId: string | null;
  accountLabel: string | null;
  credentialFields: IntegrationCredentialField[];
  actions: IntegrationActionSummary[];
  updatedAt: string | null;
}

export interface AutoCreateIntegrationResponse {
  mode: 'CONNECTED';
  appKey: string;
  connected: true;
  accountLabel: string;
  managed: true;
}

export type ConnectIntegrationResponse =
  | {
      mode: 'OAUTH_REDIRECT';
      appKey: string;
      authUrl: string;
      authorizationUrl: string;
      /** Deep-link path for WebBrowser (e.g. oauth-callback for Google). */
      redirectPath?: string;
    }
  | {
      mode: 'CONNECTED';
      appKey: string;
      connected: true;
      accountLabel: string;
    };

export interface GoogleWorkspaceStatus {
  connected: boolean;
  status: 'CONNECTED' | 'DISCONNECTED';
  email: string | null;
}

export interface ConnectIntegrationPayload {
  apiKey?: string;
  metadata?: Record<string, unknown>;
}

export interface AppLiveLiveActionResult {
  executed: boolean;
  actionKey: string;
  result: Record<string, unknown>;
  dashboard: AppLiveDashboardPayload;
}

export interface AppLiveDashboardPayload {
  appKey: string;
  displayName: string;
  category: IntegrationCategory | string;
  logoUrl?: string | null;
  status: 'ACTIVE' | 'NEEDS_ATTENTION' | 'DISCONNECTED';
  statusSummary: string;
  syncedAt: string;
  kpis: Array<{
    label: string;
    value: string;
    subtext?: string;
    tone?: 'default' | 'success' | 'warning';
  }>;
  sections: Array<{
    id: string;
    title: string;
    emptyText: string;
    items: Array<{
      id: string;
      title: string;
      subtitle?: string;
      statusBadge?: string;
      statusTone?: 'success' | 'warning' | 'muted';
      createdByJeenu?: boolean;
      metrics?: Array<{ label: string; value: string }>;
      toggleAction?: {
        actionKey: string;
        targetId: string;
        currentState: 'ACTIVE' | 'PAUSED';
      };
    }>;
  }>;
  recentExecutions: Array<{
    id: string;
    title: string;
    status: string;
    timestamp: string;
    detail?: string;
  }>;
  quickPrompts: Array<{
    label: string;
    prompt: string;
  }>;
  generativeUi: {
    surfaceId: string;
    title: string;
    subtitle?: string;
    blocks: GenerativeUiBlock[];
  };
}
