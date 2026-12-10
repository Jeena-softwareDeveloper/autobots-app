import type { ApiSuccessResponse } from '../types/api.types';
import type {
  AutopilotFeedItem,
  AutopilotUserAction,
  BusinessBlueprint,
  UpdateWorkflowPayload,
  WorkflowDetail,
  WorkflowListItem,
  WorkflowRunItem
} from '../types/workflow.types';
import { apiClient } from './apiClient';

export const workflowService = {
  async getBlueprint(): Promise<BusinessBlueprint> {
    const response = await apiClient.get<ApiSuccessResponse<BusinessBlueprint>>('/blueprint');
    return response.data.data;
  },

  async regenerateBlueprint(): Promise<BusinessBlueprint> {
    const response = await apiClient.post<ApiSuccessResponse<BusinessBlueprint>>(
      '/blueprint/regenerate',
      {},
      { timeout: 60000 }
    );
    return response.data.data;
  },

  async acknowledgeBlueprint(): Promise<void> {
    await apiClient.post('/blueprint/ack', {});
  },

  async listWorkflows(): Promise<WorkflowListItem[]> {
    const response = await apiClient.get<ApiSuccessResponse<{ items: WorkflowListItem[] }>>(
      '/workflows'
    );
    return response.data.data.items;
  },

  async getWorkflow(workflowId: string): Promise<WorkflowDetail> {
    const response = await apiClient.get<ApiSuccessResponse<WorkflowDetail>>(
      `/workflows/${workflowId}`
    );
    return response.data.data;
  },

  async updateWorkflow(workflowId: string, payload: UpdateWorkflowPayload): Promise<WorkflowDetail> {
    const response = await apiClient.patch<ApiSuccessResponse<WorkflowDetail>>(
      `/workflows/${workflowId}`,
      payload
    );
    return response.data.data;
  },

  async listRuns(workflowId: string, limit = 20): Promise<WorkflowRunItem[]> {
    const response = await apiClient.get<ApiSuccessResponse<{ items: WorkflowRunItem[] }>>(
      `/workflows/${workflowId}/runs`,
      { params: { limit } }
    );
    return response.data.data.items;
  }
};

export const autopilotService = {
  async getFeed(limit = 20): Promise<AutopilotFeedItem[]> {
    const response = await apiClient.get<ApiSuccessResponse<{ items: AutopilotFeedItem[] }>>(
      '/autopilot/feed',
      { params: { limit } }
    );
    return response.data.data.items;
  },

  async act(suggestionId: string, action: AutopilotUserAction): Promise<{ status: string }> {
    const response = await apiClient.post<ApiSuccessResponse<{ status: string }>>(
      `/autopilot/${suggestionId}/act`,
      { action },
      { timeout: 90000 }
    );
    return response.data.data;
  },

  async getSettings(): Promise<{ autopilotEnabled: boolean }> {
    const response = await apiClient.get<ApiSuccessResponse<{ autopilotEnabled: boolean }>>(
      '/autopilot/settings'
    );
    return response.data.data;
  },

  async updateSettings(autopilotEnabled: boolean): Promise<{ autopilotEnabled: boolean }> {
    const response = await apiClient.patch<ApiSuccessResponse<{ autopilotEnabled: boolean }>>(
      '/autopilot/settings',
      { autopilotEnabled }
    );
    return response.data.data;
  }
};
