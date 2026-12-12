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
  country?: string | null;
  city?: string | null;
  state?: string | null;
  businessPhone?: string | null;
  currencyCode?: string | null;
  businessCategory: string;
  businessDetails?: string | null;
  upiId?: string | null;
  upiPayeeName?: string | null;
  bankName?: string | null;
  bankAccountHolder?: string | null;
  bankAccountNumber?: string | null;
  bankIfscCode?: string | null;
  onboardingStep?: number;
  onboardingCompleted?: boolean;
  planStatus: PlanStatus;
  /** Name the owner gave their AI assistant; null until named. */
  assistantName?: string | null;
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
  bankName: string | null;
  bankAccountHolder: string | null;
  bankAccountNumber: string | null;
  bankIfscCode: string | null;
  isConfigured: boolean;
}

export interface UpdateUpiConfigPayload {
  upiId?: string;
  upiPayeeName?: string;
  bankName?: string;
  bankAccountHolder?: string;
  bankAccountNumber?: string;
  bankIfscCode?: string;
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

export interface TenantOnboardingPayload extends BusinessIntake {
  ownerName?: string;
  businessName: string;
  industry: string;
  businessDetails?: string;
  country?: string;
  city?: string;
  state?: string;
  businessPhone?: string;
  preferredLanguage: import('./auth.types').PreferredLanguage;
  currencyCode: string;
  gstin?: string;
  businessAddress?: string;
  upiId?: string;
  bankName?: string;
  bankAccountHolder?: string;
  bankAccountNumber?: string;
  bankIfscCode?: string;
}

export type CustomerType = 'B2C' | 'B2B' | 'BOTH';
export type ServiceArea = 'LOCAL' | 'STATE' | 'PAN_INDIA';
export type PrimaryGoal = 'MORE_LEADS' | 'WHATSAPP_CLOSING' | 'PAYMENT_RECOVERY' | 'REPEAT_ORDERS';
export type CustomerLanguage = 'ta_en' | 'tanglish' | 'hi' | 'en';
export type BrandTone = 'FRIENDLY_LOCAL' | 'PROFESSIONAL' | 'URGENT_OFFER';

export interface WorkingHours {
  days: 'ALL_DAYS' | 'MON_SAT' | 'MON_FRI';
  open: string;
  close: string;
}

/** Structured business answers; anything skipped is filled by industry smart defaults on the server. */
export interface BusinessIntake {
  productsOrServices?: string;
  priceRange?: string;
  customerType?: CustomerType | null;
  serviceArea?: ServiceArea | null;
  targetCustomers?: string;
  primaryGoal?: PrimaryGoal | null;
  customerLanguages?: CustomerLanguage[];
  brandTone?: BrandTone | null;
  workingHours?: WorkingHours | null;
  paymentLink?: string;
}

export interface AutoSetupSummary {
  tenantId: string;
  industryKey: string;
  industryLabel: string;
  aiSystemTone: string;
  playbookSource: string;
  quickActions: Array<{ key: string; label: string; prompt: string }>;
  workflows: { total: number; on: number; waitingForApp: number; off: number };
  dailyBriefing: { hourIst: number; status: string | null };
  defaultedFields: string[];
  aiPhase: 'completed' | 'scheduled' | 'skipped' | 'timed_out';
}

export interface TenantOnboardingResult {
  user: import('./auth.types').Profile;
  tenant: {
    id: string;
    businessName: string;
    gstin: string | null;
    businessAddress: string | null;
    country?: string | null;
    city?: string | null;
    state?: string | null;
    businessPhone?: string | null;
    currencyCode?: string | null;
    businessCategory: string;
    businessDetails: string | null;
    upiId: string | null;
    upiPayeeName: string | null;
    bankName: string | null;
    bankAccountHolder: string | null;
    bankAccountNumber: string | null;
    bankIfscCode: string | null;
    onboardingStep?: number;
    onboardingCompleted?: boolean;
    planStatus: PlanStatus;
    createdAt: string;
    updatedAt: string;
  };
  skills: TenantSkillRecord[];
  setup?: AutoSetupSummary | null;
}

export interface KnowledgeDocument {
  id: string;
  tenantId: string;
  skillId?: string | null;
  title: string;
  fileName?: string | null;
  mimeType?: string | null;
  docType: KnowledgeDocType;
  status: KnowledgeStatus;
  createdAt: string;
  updatedAt: string;
  uploadedBy: {
    id: string;
    fullName: string;
  };
}

export type SkillCategory = 'PRICING' | 'CATALOG' | 'FAQ' | 'POLICY' | 'WORKFLOW';

export interface FormattedTenantSkill {
  id: string;
  tenantId: string;
  skillKey: string;
  title: string;
  category: SkillCategory;
  customPrompt: string;
  isEnabled: boolean;
  isCore: boolean;
  sourceDocumentId: string | null;
  sourceDocumentTitle: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface CreateTenantSkillPayload {
  title: string;
  category: SkillCategory;
  customPrompt: string;
  isEnabled?: boolean;
}

export interface UpdateTenantSkillPayload {
  title?: string;
  category?: SkillCategory;
  customPrompt?: string;
  isEnabled?: boolean;
}

export interface StructuredSkillTable {
  headers: string[];
  rows: string[][];
}

export interface TenantSkillDetailResult {
  skill: FormattedTenantSkill;
  sourceDocument: {
    id: string;
    title: string;
    fileName: string | null;
    mimeType: string | null;
    docType: string;
    status: string;
    rawContent: string;
    createdAt: string;
  } | null;
  table: StructuredSkillTable | null;
  notes: string[];
}

export interface CreateKnowledgeDocumentPayload {
  title: string;
  docType: KnowledgeDocType;
  rawContent: string;
}

export interface UploadKnowledgeFileResult {
  document: KnowledgeDocument;
  jobId: string | null;
  detectedKind: 'image' | 'pdf' | 'spreadsheet' | 'docx' | 'text';
  extractedTextPreview: string;
  extractedSkills: FormattedTenantSkill[];
}

export interface PolishBusinessDetailsPayload {
  businessName?: string;
  industry?: string;
  rawText: string;
  preferredLanguage?: import('./auth.types').PreferredLanguage;
}

export interface OnboardingDraftState {
  tenantId: string | null;
  onboardingCompleted: boolean;
  onboardingStep: number;
  ownerName: string;
  businessName: string;
  industry: string;
  businessDetails: string;
  country: string;
  city: string;
  state: string;
  businessPhone: string;
  currencyCode: string;
  preferredLanguage: import('./auth.types').PreferredLanguage;
  businessAddress: string;
  gstin: string;
  upiId: string;
  bankName: string;
  bankAccountHolder: string;
  bankAccountNumber: string;
  bankIfscCode: string;
  productsOrServices?: string;
  priceRange?: string;
  customerType?: CustomerType | null;
  serviceArea?: ServiceArea | null;
  targetCustomers?: string;
  primaryGoal?: PrimaryGoal | null;
  customerLanguages?: CustomerLanguage[];
  brandTone?: BrandTone | null;
  workingHours?: WorkingHours | null;
  paymentLink?: string;
}

export interface SaveOnboardingDraftPayload extends BusinessIntake {
  ownerName?: string;
  businessName?: string;
  industry?: string;
  businessDetails?: string;
  country?: string;
  city?: string;
  state?: string;
  businessPhone?: string;
  currencyCode?: string;
  preferredLanguage?: import('./auth.types').PreferredLanguage;
  businessAddress?: string;
  gstin?: string;
  upiId?: string;
  bankName?: string;
  bankAccountHolder?: string;
  bankAccountNumber?: string;
  bankIfscCode?: string;
  onboardingStep?: number;
}

export interface SaveOnboardingDraftResponse {
  tenantId: string;
  onboardingStep: number;
  onboardingCompleted: boolean;
  savedAt: string;
}
