import type { ApiSuccessResponse, CursorPage } from '../types/api.types';
import type {
  AiVoiceCall,
  CaptureLeadPayload,
  CaptureLeadResponse,
  CreateLeadPayload,
  DiscoverLeadsPayload,
  DiscoverLeadsResponse,
  Lead,
  ListLeadsParams,
  LogLeadActivityPayload,
  StartAiCallResponse,
  UpdateLeadPayload
} from '../types/lead.types';
import { apiClient } from './apiClient';

export const leadService = {
  async discoverLeads(payload: DiscoverLeadsPayload): Promise<DiscoverLeadsResponse> {
    const response = await apiClient.post<ApiSuccessResponse<DiscoverLeadsResponse>>(
      '/leads/discover',
      payload
    );
    return response.data.data;
  },

  async captureLead(payload: CaptureLeadPayload): Promise<CaptureLeadResponse> {
    const response = await apiClient.post<ApiSuccessResponse<CaptureLeadResponse>>(
      '/leads/capture',
      payload
    );
    return response.data.data;
  },

  async createLead(payload: CreateLeadPayload): Promise<Lead> {
    const response = await apiClient.post<ApiSuccessResponse<Lead>>('/leads', payload);
    return response.data.data;
  },

  async listLeads(params: ListLeadsParams = {}): Promise<CursorPage<Lead>> {
    const response = await apiClient.get<ApiSuccessResponse<CursorPage<Lead>>>('/leads', {
      params
    });
    return response.data.data;
  },

  async getLead(leadId: string): Promise<Lead> {
    const response = await apiClient.get<ApiSuccessResponse<Lead>>(
      `/leads/${encodeURIComponent(leadId)}`
    );
    return response.data.data;
  },

  async updateLead(leadId: string, payload: UpdateLeadPayload): Promise<Lead> {
    const response = await apiClient.patch<ApiSuccessResponse<Lead>>(
      `/leads/${encodeURIComponent(leadId)}`,
      payload
    );
    return response.data.data;
  },

  async logActivity(leadId: string, payload: LogLeadActivityPayload): Promise<Lead> {
    const response = await apiClient.post<ApiSuccessResponse<Lead>>(
      `/leads/${encodeURIComponent(leadId)}/activity`,
      payload
    );
    return response.data.data;
  },

  async startAiCall(leadId: string, objective?: string): Promise<StartAiCallResponse> {
    const response = await apiClient.post<ApiSuccessResponse<StartAiCallResponse>>(
      `/leads/${encodeURIComponent(leadId)}/ai-call`,
      objective ? { objective } : {}
    );
    return response.data.data;
  },

  async listAiCalls(leadId: string): Promise<AiVoiceCall[]> {
    const response = await apiClient.get<ApiSuccessResponse<{ calls: AiVoiceCall[] }>>(
      `/leads/${encodeURIComponent(leadId)}/ai-calls`
    );
    return response.data.data.calls;
  },

  async launchOutreach(
    leadIds: string[]
  ): Promise<{ jobId: string | null; queuedCount: number }> {
    const response = await apiClient.post<
      ApiSuccessResponse<{ jobId: string | null; queuedCount: number }>
    >('/leads/outreach', { leadIds });
    return response.data.data;
  }
};
