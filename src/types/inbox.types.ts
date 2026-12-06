import type { LeadStatus } from './lead.types';

export type SenderType = 'LEAD' | 'AI_BOT' | 'HUMAN_STAFF';

export type MessageType = 'TEXT' | 'AUDIO' | 'DOCUMENT' | 'PAYMENT_LINK';

export interface Conversation {
  id: string;
  tenantId: string;
  unreadCount: number;
  lastMessagePreview: string | null;
  lastMessageAt: string | null;
  updatedAt: string;
  lead: {
    id: string;
    contactName: string;
    contactPhone: string;
    companyName: string | null;
    status: LeadStatus;
    aiAutoReply: boolean;
    aiSummary: string | null;
  };
}

export interface Message {
  id: string;
  tenantId: string;
  conversationId: string;
  senderType: SenderType;
  messageType: MessageType;
  content: string;
  mediaUrl: string | null;
  externalMessageId: string | null;
  deliveryStatus: string;
  createdAt: string;
  senderProfile: {
    id: string;
    fullName: string;
    avatarUrl: string | null;
  } | null;
}

export interface ListConversationsParams {
  cursor?: string;
  limit?: number;
  onlyHot?: boolean;
  unreadOnly?: boolean;
}
