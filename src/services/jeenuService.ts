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
import { apiClient } from './apiClient';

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