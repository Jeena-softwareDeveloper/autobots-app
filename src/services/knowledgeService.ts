import type { ApiSuccessResponse, CursorPage } from '../types/api.types';
import type {
  CreateKnowledgeDocumentPayload,
  KnowledgeDocument
} from '../types/tenant.types';
import { apiClient } from './apiClient';

export const knowledgeService = {
  async uploadDocument(
    payload: CreateKnowledgeDocumentPayload
  ): Promise<{ document: KnowledgeDocument; jobId: string | null }> {
    const response = await apiClient.post<
      ApiSuccessResponse<{ document: KnowledgeDocument; jobId: string | null }>
    >('/tenants/knowledge', payload);
    return response.data.data;
  },

  async listDocuments(cursor?: string): Promise<CursorPage<KnowledgeDocument>> {
    const response = await apiClient.get<
      ApiSuccessResponse<CursorPage<KnowledgeDocument>>
    >('/tenants/knowledge', {
      params: cursor ? { cursor } : undefined
    });
    return response.data.data;
  },

  async deleteDocument(documentId: string): Promise<{ deleted: true }> {
    const response = await apiClient.delete<ApiSuccessResponse<{ deleted: true }>>(
      `/tenants/knowledge/${encodeURIComponent(documentId)}`
    );
    return response.data.data;
  }
};
