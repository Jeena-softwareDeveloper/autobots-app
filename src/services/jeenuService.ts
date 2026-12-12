import type { ApiSuccessResponse } from '../types/api.types';
import type {
  JeenuApprovePayload,
  JeenuApproveResult,
  JeenuChatHistoryResult,
  JeenuChatPayload,
  JeenuClearChatResult,
  JeenuChatResult,
  JeenuQuickActionsResult,
  JeenuRecordHistoryPayload,
  JeenuTasksHubResult
} from '../types/jeenu.types';
import { env } from '../config/env';
import { useTenantStore } from '../store/tenantStore';
import { apiClient, ApiClientError } from './apiClient';
import { tokenStorage } from './tokenStorage';

export type JeenuChatStreamHandlers = {
  onMeta?: (meta: { sessionId: string; assistantName: string | null }) => void;
  onStatus?: (message: string) => void;
  onTextDelta?: (delta: string) => void;
};

type StreamEvent =
  | { type: 'meta'; sessionId: string; assistantName: string | null }
  | { type: 'status'; message: string }
  | { type: 'text'; delta: string }
  | { type: 'done'; result: JeenuChatResult }
  | { type: 'error'; message: string; code?: string };

function parseSseBlock(block: string): { event: string; data: string } | null {
  const lines = block.split(/\r?\n/);
  let event = 'message';
  const dataLines: string[] = [];
  for (const line of lines) {
    if (line.startsWith('event:')) {
      event = line.slice(6).trim();
    } else if (line.startsWith('data:')) {
      dataLines.push(line.slice(5).trim());
    }
  }
  if (dataLines.length === 0) {
    return null;
  }
  return { event, data: dataLines.join('\n') };
}

async function readSseChatStream(
  response: Response,
  handlers?: JeenuChatStreamHandlers
): Promise<JeenuChatResult> {
  const body = response.body;
  if (!body || typeof body.getReader !== 'function') {
    throw new ApiClientError(0, 'STREAM_UNSUPPORTED', 'Streaming body not available on this runtime');
  }

  const reader = body.getReader();
  const decoder = new TextDecoder();
  let buffer = '';
  const state: {
    finalResult: JeenuChatResult | null;
    streamError: { message: string; code?: string } | null;
  } = {
    finalResult: null,
    streamError: null
  };

  const handleEvent = (_rawEvent: string, rawData: string): void => {
    let parsed: StreamEvent;
    try {
      parsed = JSON.parse(rawData) as StreamEvent;
    } catch {
      return;
    }
    switch (parsed.type) {
      case 'meta':
        handlers?.onMeta?.({
          sessionId: parsed.sessionId,
          assistantName: parsed.assistantName ?? null
        });
        return;
      case 'status':
        handlers?.onStatus?.(parsed.message);
        return;
      case 'text':
        handlers?.onTextDelta?.(parsed.delta);
        return;
      case 'done':
        state.finalResult = parsed.result;
        return;
      case 'error':
        state.streamError = { message: parsed.message, code: parsed.code };
        return;
      default:
        return;
    }
  };

  while (true) {
    const { done, value } = await reader.read();
    if (done) {
      break;
    }
    buffer += decoder.decode(value, { stream: true });
    const parts = buffer.split(/\r?\n\r?\n/);
    buffer = parts.pop() ?? '';
    for (const part of parts) {
      const parsed = parseSseBlock(part.trim());
      if (parsed) {
        handleEvent(parsed.event, parsed.data);
      }
    }
  }

  if (buffer.trim()) {
    const parsed = parseSseBlock(buffer.trim());
    if (parsed) {
      handleEvent(parsed.event, parsed.data);
    }
  }

  if (state.streamError) {
    throw new ApiClientError(
      400,
      state.streamError.code ?? 'CHAT_STREAM_ERROR',
      state.streamError.message
    );
  }
  if (!state.finalResult) {
    throw new ApiClientError(0, 'CHAT_STREAM_INCOMPLETE', 'Chat stream ended without a final result');
  }
  return state.finalResult;
}

export const jeenuService = {
  async getQuickActions(): Promise<JeenuQuickActionsResult> {
    const response = await apiClient.get<ApiSuccessResponse<JeenuQuickActionsResult>>(
      '/jeenu/quick-actions'
    );
    return response.data.data;
  },

  async getHistory(options?: {
    sessionId?: string;
    beforeId?: string;
    limit?: number;
    sessionsLimit?: number;
  }): Promise<JeenuChatHistoryResult> {
    const params: Record<string, string | number> = {};
    if (options?.sessionId) {
      params['sessionId'] = options.sessionId;
    }
    if (options?.beforeId) {
      params['beforeId'] = options.beforeId;
    }
    if (options?.limit) {
      params['limit'] = options.limit;
    }
    if (options?.sessionsLimit) {
      params['sessionsLimit'] = options.sessionsLimit;
    }

    const response = await apiClient.get<ApiSuccessResponse<JeenuChatHistoryResult>>(
      '/jeenu/history',
      {
        params: Object.keys(params).length > 0 ? params : undefined
      }
    );
    return response.data.data;
  },

  async recordHistory(
    payload: JeenuRecordHistoryPayload
  ): Promise<{ sessionId: string; messageIds: string[] }> {
    const response = await apiClient.post<
      ApiSuccessResponse<{ sessionId: string; messageIds: string[] }>
    >('/jeenu/history/record', payload);
    return response.data.data;
  },

  async clearChat(): Promise<JeenuClearChatResult> {
    const response = await apiClient.post<ApiSuccessResponse<JeenuClearChatResult>>('/jeenu/chat/clear');
    return response.data.data;
  },

  async deleteSession(sessionId: string): Promise<{ deleted: boolean }> {
    const response = await apiClient.delete<ApiSuccessResponse<{ deleted: boolean }>>(
      `/jeenu/sessions/${sessionId}`
    );
    return response.data.data;
  },

  async chat(payload: JeenuChatPayload): Promise<JeenuChatResult> {
    const response = await apiClient.post<ApiSuccessResponse<JeenuChatResult>>(
      '/jeenu/chat',
      payload,
      { timeout: 90000 }
    );
    return response.data.data;
  },

  /**
   * SSE chat stream. Falls back is handled by the caller (HomeDashboardScreen).
   * Sends the same payload shape as /jeenu/chat including attachments.
   */
  async chatStream(
    payload: JeenuChatPayload,
    handlers?: JeenuChatStreamHandlers
  ): Promise<JeenuChatResult> {
    const baseUrl = env.API_BASE_URL.replace(/\/+$/, '');
    const [accessToken, storedTenantId] = await Promise.all([
      tokenStorage.getAccessToken(),
      tokenStorage.getActiveTenantId()
    ]);
    const activeTenantId = useTenantStore.getState().activeTenantId ?? storedTenantId;
    const headers: Record<string, string> = {
      Accept: 'text/event-stream',
      'Content-Type': 'application/json'
    };
    if (accessToken) {
      headers['Authorization'] = `Bearer ${accessToken}`;
    }
    if (activeTenantId) {
      headers['x-tenant-id'] = activeTenantId;
    }

    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 120000);
    try {
      const response = await fetch(`${baseUrl}/jeenu/chat/stream`, {
        method: 'POST',
        headers,
        body: JSON.stringify(payload),
        signal: controller.signal
      });

      if (!response.ok) {
        let message = `Chat stream failed (${response.status})`;
        let code = 'HTTP_ERROR';
        try {
          const json = (await response.json()) as {
            error?: { message?: string; code?: string };
          };
          if (json.error?.message) message = json.error.message;
          if (json.error?.code) code = json.error.code;
        } catch {
          // keep defaults
        }
        throw new ApiClientError(response.status, code, message);
      }

      return await readSseChatStream(response, handlers);
    } catch (error) {
      if (error instanceof ApiClientError) {
        throw error;
      }
      if (controller.signal.aborted) {
        throw new ApiClientError(0, 'TIMEOUT_ERROR', 'Server took too long to respond. Please try again.');
      }
      throw new ApiClientError(
        0,
        'NETWORK_ERROR',
        error instanceof Error ? error.message : 'Unable to stream chat response'
      );
    } finally {
      clearTimeout(timer);
    }
  },

  async approveAction(payload: JeenuApprovePayload): Promise<JeenuApproveResult> {
    const response = await apiClient.post<ApiSuccessResponse<JeenuApproveResult>>(
      '/jeenu/approve',
      payload,
      { timeout: 90000 }
    );
    return response.data.data;
  },

  async getTasksHub(): Promise<JeenuTasksHubResult> {
    const response = await apiClient.get<ApiSuccessResponse<JeenuTasksHubResult>>(
      '/jeenu/tasks-hub'
    );
    return response.data.data;
  },

  async listMemories(): Promise<{
    memories: Array<{
      id: string;
      fact: string;
      category: string;
      supportingQuote: string;
      createdAt: string;
    }>;
  }> {
    const response = await apiClient.get<
      ApiSuccessResponse<{
        memories: Array<{
          id: string;
          fact: string;
          category: string;
          supportingQuote: string;
          createdAt: string;
        }>;
      }>
    >('/jeenu/memories');
    return response.data.data;
  },

  async deleteMemory(memoryId: string): Promise<{ deleted: boolean }> {
    const response = await apiClient.delete<ApiSuccessResponse<{ deleted: boolean }>>(
      `/jeenu/memories/${memoryId}`
    );
    return response.data.data;
  },

  async toggleAutomationRule(
    ruleId: string,
    isActive: boolean
  ): Promise<{ id: string; isActive: boolean }> {
    const response = await apiClient.patch<
      ApiSuccessResponse<{ id: string; isActive: boolean }>
    >(`/automations/${encodeURIComponent(ruleId)}/toggle`, { isActive });
    return response.data.data;
  }
};
