export type LeadStatus =
  | 'NEW'
  | 'AI_CHATTING'
  | 'HOT'
  | 'QUALIFIED'
  | 'FOLLOW_UP'
  | 'CONVERTED'
  | 'WON'
  | 'LOST';

export type LeadCallOutcome =
  | 'ANSWERED_INTERESTED'
  | 'CALL_BACK_LATER'
  | 'NO_ANSWER'
  | 'CLOSED_WON'
  | 'CLOSED_LOST';

export interface LeadActivity {
  id: string;
  activityType: string;
  outcome: string | null;
  notes: string | null;
  dealAmountPaise: string | null;
  nextFollowUpAt: string | null;
  createdAt: string;
}

export interface LogLeadActivityPayload {
  outcome: LeadCallOutcome;
  notes?: string;
  nextFollowUpAt?: string;
  dealAmount?: number;
}

export type LeadSourceCode =
  | 'meta_ad'
  | 'maps_search'
  | 'manual'
  | 'whatsapp_inbound'
  | 'DISCOVERY'
  | 'CALL'
  | 'MANUAL'
  | 'CHAT';

export type CaptureLeadSource = 'CALL' | 'MANUAL' | 'CHAT';

export interface Lead {
  id: string;
  tenantId: string;
  contactName: string;
  contactPhone: string;
  companyName: string | null;
  city: string | null;
  campaignId?: string | null;
  status: LeadStatus;
  aiAutoReply: boolean;
  aiSummary: string | null;
  lastOutcome?: string | null;
  nextFollowUpAt?: string | null;
  dealAmountPaise?: string | null;
  closedAt?: string | null;
  pendingFollowUpsCount?: number;
  lastContactedAt: string | null;
  createdAt: string;
  updatedAt: string;
  activities?: LeadActivity[];
  source: {
    code: string;
    label: string;
  };
  assignedProfile: {
    id: string;
    fullName: string;
    avatarUrl: string | null;
  } | null;
  conversation?: {
    id: string;
    unreadCount: number;
    lastMessagePreview: string | null;
    lastMessageAt: string | null;
  } | null;
}

export interface DiscoverLeadsPayload {
  category: string;
  city: string;
  limit?: number;
}

export interface DiscoverLeadsResponse {
  jobId: string | null;
  discoveredCount: number;
  savedCount: number;
  duplicateCount: number;
  outreachQueuedCount: number;
  whatsappConnected: boolean;
  skillEnabled: boolean;
  leads: Lead[];
}

export interface CaptureLeadPayload {
  phone: string;
  name?: string;
  notes?: string;
  companyName?: string;
  city?: string;
  source: CaptureLeadSource;
}

export interface CaptureLeadResponse {
  lead: Lead;
  isNew: boolean;
  outreachQueued: boolean;
  outreachDelaySeconds: number | null;
  whatsappConnected: boolean;
  skillEnabled: boolean;
}

export interface CreateLeadPayload {
  contactName: string;
  contactPhone: string;
  companyName?: string;
  city?: string;
  assignedProfileId?: string;
}

export interface UpdateLeadPayload {
  status?: LeadStatus;
  aiAutoReply?: boolean;
  assignedProfileId?: string | null;
  contactName?: string;
  companyName?: string | null;
  city?: string | null;
}

export interface ListLeadsParams {
  cursor?: string;
  limit?: number;
  status?: LeadStatus;
  sourceCode?: LeadSourceCode;
  search?: string;
}
