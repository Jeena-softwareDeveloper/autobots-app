import type { LeadStatus } from './lead.types';

export type BotFlowRowKey = string;
export type BotFlowChannelKey = string;
export type BotRuntimeStatus = 'RUNNING' | 'OFFLINE' | 'PAUSED';
export type ActivityMovementFilter = 'all' | 'leads' | 'dues';

export interface LiveBotFlowItem {
  key: BotFlowRowKey;
  appKey: string;
  botName: string;
  taskName: string;
  channelKey: BotFlowChannelKey;
  integrationLabel: string;
  category?: string;
  logoUrl?: string | null;
  statusSummary?: string;
  metricKind: 'count' | 'percent' | 'paise' | 'text';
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
