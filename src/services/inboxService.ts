import type { ApiSuccessResponse, CursorPage } from '../types/api.types';
import type {
  Conversation,
  ListConversationsParams,
  Message
} from '../types/inbox.types';
import type { LeadStatus } from '../types/lead.types';
import { apiClient } from './apiClient';

export const inboxService = {
  async listConversations(
    params: ListConversationsParams = {}
  ): Promise<CursorPage<Conversation>> {
    const response = await apiClient.get<ApiSuccessResponse<CursorPage<Conversation>>>(
      '/inbox/conversations',
      { params }
    );
    return response.data.data;
  },

  async listMessages(
    conversationId: string,
    cursor?: string
  ): Promise<CursorPage<Message>> {
    const response = await apiClient.get<ApiSuccessResponse<CursorPage<Message>>>(
      `/inbox/conversations/${encodeURIComponent(conversationId)}/messages`,
      { params: cursor ? { cursor } : undefined }
    );
    return response.data.data;
  },

  async sendManualMessage(conversationId: string, content: string): Promise<Message> {
    const response = await apiClient.post<ApiSuccessResponse<Message>>(
      `/inbox/conversations/${encodeURIComponent(conversationId)}/messages`,
      { content }
    );
    return response.data.data;
  },

  async toggleAiAutoReply(
    conversationId: string,
    aiAutoReply: boolean
  ): Promise<{
    conversationId: string;
    leadId: string;
    aiAutoReply: boolean;
    leadStatus: LeadStatus;
  }> {
    const response = await apiClient.patch<
      ApiSuccessResponse<{
        conversationId: string;
        leadId: string;
        aiAutoReply: boolean;
        leadStatus: LeadStatus;
      }>
    >(`/inbox/conversations/${encodeURIComponent(conversationId)}/ai-toggle`, {
      aiAutoReply
    });
    return response.data.data;
  }
};
