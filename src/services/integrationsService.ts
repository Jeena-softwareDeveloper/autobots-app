import type { ApiSuccessResponse } from '../types/api.types';
import type {
  AppLiveDashboardPayload,
  ConnectIntegrationPayload,
  ConnectIntegrationResponse,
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

  async setAppActive(
    appKey: string,
    active: boolean
  ): Promise<{ appKey: string; active: boolean }> {
    const response = await apiClient.patch<
      ApiSuccessResponse<{ appKey: string; active: boolean }>
    >(`/integrations/${encodeURIComponent(appKey)}/active`, { active });
    return response.data.data;
  },

  async getAppLiveDashboard(appKey: string): Promise<AppLiveDashboardPayload> {
    const response = await apiClient.get<ApiSuccessResponse<AppLiveDashboardPayload>>(
      `/integrations/${encodeURIComponent(appKey)}/live-dashboard`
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
