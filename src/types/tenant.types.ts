export type PlanStatus = 'TRIAL' | 'ACTIVE' | 'SUSPENDED';

export type TenantRole = 'OWNER' | 'MANAGER' | 'STAFF';

export type OAuthProvider = 'META_ADS' | 'WHATSAPP_CLOUD';

export type OAuthStatus = 'CONNECTED' | 'EXPIRED' | 'DISCONNECTED';

export type KnowledgeDocType = 'CATALOG' | 'PRICE_LIST' | 'FAQ' | 'POLICY';

export type KnowledgeStatus = 'PROCESSING' | 'READY' | 'FAILED';

export interface TenantOwnerSummary {
  id: string;
  fullName: string;
}

export interface TenantSummary {
  id: string;
  businessName: string;
  gstin: string | null;
  businessAddress: string | null;
  businessCategory: string;
  businessDetails?: string | null;
  upiId?: string | null;
  upiPayeeName?: string | null;
  planStatus: PlanStatus;
  role: TenantRole;
  joinedAt?: string;
  createdAt?: string;
  updatedAt?: string;
  owner: TenantOwnerSummary;
}

export interface BotConfig {
  id: string;
  tenantId: string;
  autoOutreachEnabled: boolean;
  aiCloserEnabled: boolean;
  autoRecoveryEnabled: boolean;
  aiSystemTone: string;
  reminderDaysBefore: number;
  updatedByProfileId: string;
  updatedAt: string;
}

export interface TenantQuota {
  id: string;
  tenantId: string;
  planExpiresAt: string | null;
  monthlyLeadScrapeLimit: number;
  monthlyAiReplyLimit: number;
  monthlyVoiceBillLimit: number;
  monthlySmsLimit: number;
  updatedAt: string;
}

export interface CreateTenantPayload {
  businessName: string;
  gstin?: string;
  businessAddress?: string;
  businessCategory: string;
}

export interface CreateTenantResult {
  tenant: {
    id: string;
    businessName: string;
    gstin: string | null;
    businessAddress: string | null;
    businessCategory: string;
    planStatus: PlanStatus;
    createdAt: string;
    updatedAt: string;
  };
  role: TenantRole;
  botConfig: BotConfig;
  quota: TenantQuota;
}

export interface UpdateBotConfigPayload {
  autoOutreachEnabled?: boolean;
  aiCloserEnabled?: boolean;
  autoRecoveryEnabled?: boolean;
  aiSystemTone?: string;
  reminderDaysBefore?: number;
}

export interface OAuthConnectionSummary {
  id: string;
  tenantId: string;
  connectedByProfileId: string;
  provider: OAuthProvider;
  externalAccountId: string;
  metadataJson: Record<string, unknown> | null;
  status: OAuthStatus;
  expiresAt: string | null;
  updatedAt: string;
}

export interface DashboardSummary {
  totalLeads: number;
  hotLeads: number;
  unreadConversations: number;
  collectedTodayPaise: string;
  unpaidTotalPaise: string;
  unpaidInvoicesCount: number;
  overdueTotalPaise: string;
  overdueInvoicesCount: number;
  botConfig: BotConfig | null;
}

export interface TenantUpiConfig {
  upiId: string | null;
  upiPayeeName: string;
  isConfigured: boolean;
}

export interface UpdateUpiConfigPayload {
  upiId: string;
  upiPayeeName?: string;
}

export interface WhatsAppConnectionSummary {
  status: OAuthStatus;
  wabaId: string | null;
  phoneNumberId: string | null;
  displayPhoneNumber: string | null;
  verifiedName: string | null;
  connectedAt: string | null;
}

export interface TenantSkillRecord {
  id: string;
  tenantId: string;
  skillKey: string;
  isEnabled: boolean;
  customPrompt: string | null;
  configJson: Record<string, unknown> | null;
}

export interface TenantOnboardingPayload {
  businessName: string;
  industry: string;
  businessDetails?: string;
  preferredLanguage: 'ta' | 'en' | 'hi' | 'te' | 'kn' | 'ml';
  currencyCode: string;
  gstin?: string;
  businessAddress?: string;
  upiId?: string;
}

export interface TenantOnboardingResult {
  user: import('./auth.types').Profile;
  tenant: {
    id: string;
    businessName: string;
    gstin: string | null;
    businessAddress: string | null;
    businessCategory: string;
    businessDetails: string | null;
    upiId: string | null;
    upiPayeeName: string | null;
    planStatus: PlanStatus;
    createdAt: string;
    updatedAt: string;
  };
  skills: TenantSkillRecord[];
}

export interface KnowledgeDocument {
  id: string;
  tenantId: string;
  title: string;
  docType: KnowledgeDocType;
  status: KnowledgeStatus;
  createdAt: string;
  updatedAt: string;
  uploadedBy: {
    id: string;
    fullName: string;
  };
}

export interface CreateKnowledgeDocumentPayload {
  title: string;
  docType: KnowledgeDocType;
  rawContent: string;
}

export interface PolishBusinessDetailsPayload {
  businessName?: string;
  industry?: string;
  rawText: string;
  preferredLanguage?: import('./auth.types').PreferredLanguage;
}
