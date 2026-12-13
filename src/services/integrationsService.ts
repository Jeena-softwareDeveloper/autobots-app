import type { ApiSuccessResponse } from '../types/api.types';
import type {
  AppLiveDashboardPayload,
  AppLiveLiveActionResult,
  AutoCreateIntegrationResponse,
  ConnectIntegrationPayload,
  ConnectIntegrationResponse,
  GoogleWorkspaceStatus,
  IntegrationCatalogItem
} from '../types/integrations.types';
import { apiClient } from './apiClient';

export const integrationsService = {
  async listCatalog(): Promise<IntegrationCatalogItem[]> {
    const response = await apiClient.get<ApiSuccessResponse<IntegrationCatalogItem[]>>(
      '/integrations/catalog'
    );
    return response.data.data;
  },

  async connectGoogle(): Promise<ConnectIntegrationResponse> {
    const response = await apiClient.post<ApiSuccessResponse<ConnectIntegrationResponse>>(
      '/integrations/google/connect',
      {}
    );
    return response.data.data;
  },

  async getGoogleStatus(): Promise<GoogleWorkspaceStatus> {
    const response = await apiClient.get<ApiSuccessResponse<GoogleWorkspaceStatus>>(
      '/integrations/google/status'
    );
    return response.data.data;
  },

  async disconnectGoogle(): Promise<{ disconnected: true }> {
    const response = await apiClient.delete<ApiSuccessResponse<{ disconnected: true }>>(
      '/integrations/google'
    );
    return response.data.data;
  },

  async connectApp(
    appKey: string,
    payload?: ConnectIntegrationPayload
  ): Promise<ConnectIntegrationResponse> {
    const response = await apiClient.post<ApiSuccessResponse<ConnectIntegrationResponse>>(
      `/integrations/${encodeURIComponent(appKey)}/connect`,
      payload ?? {}
    );
    return response.data.data;
  },

  /** 1-tap managed activation using platform keys (e.g. AI Voice Call). */
  async autoCreateApp(appKey: string): Promise<AutoCreateIntegrationResponse> {
    const response = await apiClient.post<ApiSuccessResponse<AutoCreateIntegrationResponse>>(
      `/integrations/${encodeURIComponent(appKey)}/auto-create`,
      {}
    );
    return response.data.data;
  },

  async setAppActive(
    appKey: string,
    active: boolean
  ): Promise<{ appKey: string; active: boolean }> {
    const response = await apiClient.patch<
      ApiSuccessResponse<{ appKey: string; active: boolean }>
    >(`/integrations/${encodeURIComponent(appKey)}/active`, { active });
    return response.data.data;
  },

  async getAppLiveDashboard(
    appKey: string,
    options?: { refresh?: boolean }
  ): Promise<AppLiveDashboardPayload> {
    const suffix = options?.refresh ? '?refresh=true' : '';
    const response = await apiClient.get<ApiSuccessResponse<AppLiveDashboardPayload>>(
      `/integrations/${encodeURIComponent(appKey)}/live-dashboard${suffix}`
    );
    return response.data.data;
  },

  async runLiveAction(
    appKey: string,
    actionKey: string,
    inputs?: Record<string, unknown>
  ): Promise<AppLiveLiveActionResult> {
    const response = await apiClient.post<ApiSuccessResponse<AppLiveLiveActionResult>>(
      `/integrations/${encodeURIComponent(appKey)}/live-action`,
      { actionKey, inputs: inputs ?? {} }
    );
    return response.data.data;
  },

  async executeAction(
    appKey: string,
    actionKey: string,
    inputs: Record<string, unknown>
  ): Promise<Record<string, unknown>> {
    const response = await apiClient.post<ApiSuccessResponse<Record<string, unknown>>>(
      `/integrations/${encodeURIComponent(appKey)}/actions/${encodeURIComponent(actionKey)}`,
      inputs
    );
    return response.data.data;
  },

  async disconnectApp(appKey: string): Promise<{ disconnected: true }> {
    const response = await apiClient.delete<ApiSuccessResponse<{ disconnected: true }>>(
      `/integrations/${encodeURIComponent(appKey)}`
    );
    return response.data.data;
  }
};
