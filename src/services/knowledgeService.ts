import type { ApiSuccessResponse, CursorPage } from '../types/api.types';
import type {
  CreateKnowledgeDocumentPayload,
  FormattedTenantSkill,
  KnowledgeDocType,
  KnowledgeDocument,
  UploadKnowledgeFileResult
} from '../types/tenant.types';
import { apiClient, uploadFileMultipart } from './apiClient';

export const knowledgeService = {
  async uploadDocument(
    payload: CreateKnowledgeDocumentPayload
  ): Promise<{
    document: KnowledgeDocument;
    jobId: string | null;
    extractedSkills?: FormattedTenantSkill[];
  }> {
    const response = await apiClient.post<
      ApiSuccessResponse<{
        document: KnowledgeDocument;
        jobId: string | null;
        extractedSkills?: FormattedTenantSkill[];
      }>
    >('/tenants/knowledge', payload);
    return response.data.data;
  },

  async uploadFile(params: {
    fileUri: string;
    fileName: string;
    mimeType: string;
    title?: string;
    docType: KnowledgeDocType;
  }): Promise<UploadKnowledgeFileResult> {
    return uploadFileMultipart<UploadKnowledgeFileResult>({
      path: '/tenants/knowledge/upload',
      fileUri: params.fileUri,
      fieldName: 'file',
      mimeType: params.mimeType || 'application/octet-stream',
      timeoutMs: 60000,
      parameters: {
        docType: params.docType,
        ...(params.title?.trim() ? { title: params.title.trim() } : {})
      }
    });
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
