import type { ApiSuccessResponse } from '../types/api.types';
import type {
  JeenuApprovePayload,
  JeenuApproveResult,
  JeenuChatPayload,
  JeenuChatResult,
  JeenuQuickActionsResult
} from '../types/jeenu.types';
import { apiClient } from './apiClient';

export const jeenuService = {
  async getQuickActions(): Promise<JeenuQuickActionsResult> {
    const response = await apiClient.get<ApiSuccessResponse<JeenuQuickActionsResult>>(
      '/jeenu/quick-actions'
    );
    return response.data.data;
  },

  async chat(payload: JeenuChatPayload): Promise<JeenuChatResult> {
    const response = await apiClient.post<ApiSuccessResponse<JeenuChatResult>>(
      '/jeenu/chat',
      payload
    );
    return response.data.data;
  },

  async approveAction(payload: JeenuApprovePayload): Promise<JeenuApproveResult> {
    const response = await apiClient.post<ApiSuccessResponse<JeenuApproveResult>>(
      '/jeenu/approve',
      payload
    );
    return response.data.data;
  }
};
