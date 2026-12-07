import type { LeadStatus } from './lead.types';

export type BotFlowRowKey = 'lead_fetch' | 'ad_chats' | 'pixel_sync' | 'conversion';
export type BotFlowChannelKey = 'meta_ads' | 'whatsapp' | 'instagram' | 'upi';
export type BotActivityChannel = 'meta_ads' | 'whatsapp' | 'instagram' | 'upi_pay';
export type BotActivityRange = 'today' | '7d' | 'all';
export type BotRuntimeStatus = 'RUNNING' | 'OFFLINE' | 'PAUSED';
export type ActivityMovementFilter = 'all' | 'leads' | 'dues';

export interface LiveBotFlowItem {
  key: BotFlowRowKey;
  botName: string;
  taskName: string;
  channelKey: BotFlowChannelKey;
  integrationLabel: string;
  metricKind: 'count' | 'percent' | 'paise';
  metricValue: string;
  metricPaise?: string;
  connected: boolean;
  enabled: boolean;
  wireColor: string;
}

export interface LivePipelineSnapshot {
  activeLeadsCount: number;
  leadsTodayCount: number;
  liveChatsCount: number;
  waitingChatsCount: number;
  billedTodayPaise: string;
  paidTodayCount: number;
  pendingDuesPaise: string;
  dueInvoicesCount: number;
}

export type ActivityMovementTarget =
  | { kind: 'lead'; leadId: string }
  | {
      kind: 'chat';
      conversationId: string;
      contactName: string;
      contactPhone: string;
      leadStatus: LeadStatus;
    }
  | { kind: 'invoice'; invoiceId: string };

export interface ActivityMovementItem {
  id: string;
  category: 'leads' | 'dues';
  kind: 'qualifier' | 'closer' | 'dues';
  title: string;
  description: string;
  timestampIso: string;
  target: ActivityMovementTarget;
}

export interface LiveActivitiesResponse {
  flows: LiveBotFlowItem[];
  pipeline: LivePipelineSnapshot;
  movements: ActivityMovementItem[];
  channels: {
    metaConnected: boolean;
    whatsappConnected: boolean;
    instagramConnected: boolean;
    upiConnected: boolean;
  };
  latencyMs: number;
  syncedAt: string;
}

export interface BotChannelStat {
  label: string;
  value: string;
}

export interface BotChannelActivityItem {
  id: string;
  actionBadge: string;
  badgeTone: 'blue' | 'green' | 'orange' | 'neutral';
  title: string;
  description: string;
  entityType: 'lead' | 'chat' | 'invoice';
  entityId: string;
  chatMeta?: {
    contactName: string;
    contactPhone: string;
    leadStatus: LeadStatus;
  };
  amountPaise?: string;
  amount?: string;
  createdAt: string;
}

export interface BotChannelActivitiesResponse {
  channel: BotActivityChannel;
  status: BotRuntimeStatus;
  stats: BotChannelStat[];
  items: BotChannelActivityItem[];
}
