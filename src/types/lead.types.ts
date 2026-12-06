export type LeadStatus = 'NEW' | 'AI_CHATTING' | 'HOT' | 'CONVERTED' | 'LOST';

export type LeadSourceCode =
  | 'meta_ad'
  | 'maps_search'
  | 'manual'
  | 'whatsapp_inbound';

export interface Lead {
  id: string;
  tenantId: string;
  contactName: string;
  contactPhone: string;
  companyName: string | null;
  city: string | null;
  status: LeadStatus;
  aiAutoReply: boolean;
  aiSummary: string | null;
  lastContactedAt: string | null;
  createdAt: string;
  updatedAt: string;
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
