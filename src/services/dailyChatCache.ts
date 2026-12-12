import AsyncStorage from '@react-native-async-storage/async-storage';
import type { JeenuChatHistoryResult, JeenuPendingAction, JeenuPersistedMessage } from '../types/jeenu.types';
import { useAssistantNameStore } from '../store/assistantNameStore';
import { istDateKey } from '../utils/istDay';
import { jeenuService } from './jeenuService';

export interface DailyChatCache {
  dayKey: string;
  sessionId: string | null;
  messages: JeenuPersistedMessage[];
  pendingCarryOver: JeenuPersistedMessage[];
  pendingActions: JeenuPendingAction[];
}

const MAX_CACHED_MESSAGES = 20;

function cacheKey(tenantId: string): string {
  return `jeenu_chat_v2_${tenantId}`;
}

/** Returns today's cached chat, or null when the cache belongs to an earlier IST day. */
export async function readDailyChatCache(tenantId: string): Promise<DailyChatCache | null> {
  try {
    const raw = await AsyncStorage.getItem(cacheKey(tenantId));
    if (!raw) return null;
    const parsed = JSON.parse(raw) as Partial<DailyChatCache>;
    if (parsed.dayKey !== istDateKey() || !Array.isArray(parsed.messages)) return null;
    return {
      dayKey: parsed.dayKey,
      sessionId: parsed.sessionId ?? null,
      messages: parsed.messages,
      pendingCarryOver: Array.isArray(parsed.pendingCarryOver) ? parsed.pendingCarryOver : [],
      pendingActions: Array.isArray(parsed.pendingActions) ? parsed.pendingActions : []
    };
  } catch {
    return null;
  }
}

export async function writeDailyChatCache(tenantId: string, cache: DailyChatCache): Promise<void> {
  await AsyncStorage.setItem(
    cacheKey(tenantId),
    JSON.stringify({ ...cache, messages: cache.messages.slice(-MAX_CACHED_MESSAGES) })
  ).catch(() => undefined);
}

export function historyToDailyCache(res: JeenuChatHistoryResult): DailyChatCache {
  return {
    dayKey: res.dayKey ?? istDateKey(),
    sessionId: res.sessionId,
    messages: res.messages,
    pendingCarryOver: res.pendingCarryOver ?? [],
    pendingActions: res.pendingActions ?? []
  };
}

/** Hydrates today's chat from the server (which performs the IST day rollover) and caches it. */
export async function prefetchDailyChat(tenantId: string): Promise<JeenuChatHistoryResult> {
  const res = await jeenuService.getHistory({ limit: 20 });
  useAssistantNameStore.getState().syncAssistantName(tenantId, res.assistantName);
  await writeDailyChatCache(tenantId, historyToDailyCache(res));
  return res;
}
