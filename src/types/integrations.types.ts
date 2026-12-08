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
  connected: boolean;
  skillEnabled?: boolean;
  externalAccountId: string | null;
  accountLabel: string | null;
  credentialFields: IntegrationCredentialField[];
  actions: IntegrationActionSummary[];
  updatedAt: string | null;
}

export type ConnectIntegrationResponse =
  | {
      mode: 'OAUTH_REDIRECT';
      appKey: string;
      authUrl: string;
      authorizationUrl: string;
    }
  | {
      mode: 'CONNECTED';
      appKey: string;
      connected: true;
      accountLabel: string;
    };

export interface ConnectIntegrationPayload {
  apiKey?: string;
  metadata?: Record<string, unknown>;
}
