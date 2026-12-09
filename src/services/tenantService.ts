import type { ApiSuccessResponse } from '../types/api.types';
import type { UploadedTenantFile } from '../types/jeenu.types';
import type {
  BotConfig,
  CreateTenantPayload,
  CreateTenantResult,
  DashboardSummary,
  OAuthConnectionSummary,
  OAuthProvider,
  OnboardingDraftState,
  PolishBusinessDetailsPayload,
  SaveOnboardingDraftPayload,
  SaveOnboardingDraftResponse,
  TenantSummary,
  TenantOnboardingPayload,
  TenantOnboardingResult,
  TenantUpiConfig,
  UpdateBotConfigPayload,
  UpdateUpiConfigPayload,
  WhatsAppConnectionSummary
} from '../types/tenant.types';
import { apiClient, uploadFileMultipart } from './apiClient';

export const tenantService = {
  async createTenant(payload: CreateTenantPayload): Promise<CreateTenantResult> {
    const response = await apiClient.post<ApiSuccessResponse<CreateTenantResult>>(
      '/tenants',
      payload
    );
    return response.data.data;
  },

  async getMyTenants(): Promise<TenantSummary[]> {
    const response = await apiClient.get<ApiSuccessResponse<TenantSummary[]>>(
      '/tenants/mine'
    );
    return response.data.data;
  },

  async getDashboardSummary(): Promise<DashboardSummary> {
    const response = await apiClient.get<ApiSuccessResponse<DashboardSummary>>(
      '/tenants/dashboard-summary'
    );
    return response.data.data;
  },

  async getBotConfig(): Promise<BotConfig> {
    const response = await apiClient.get<ApiSuccessResponse<BotConfig>>(
      '/tenants/bot-config'
    );
    return response.data.data;
  },

  async updateBotConfig(payload: UpdateBotConfigPayload): Promise<BotConfig> {
    const response = await apiClient.patch<ApiSuccessResponse<BotConfig>>(
      '/tenants/bot-config',
      payload
    );
    return response.data.data;
  },

  async getOAuthUrl(
    provider: OAuthProvider
  ): Promise<{ provider: OAuthProvider; authorizationUrl: string }> {
    const response = await apiClient.get<
      ApiSuccessResponse<{ provider: OAuthProvider; authorizationUrl: string }>
    >(`/tenants/oauth/${encodeURIComponent(provider)}/url`);
    return response.data.data;
  },

  async getOAuthConnections(): Promise<OAuthConnectionSummary[]> {
    const response = await apiClient.get<ApiSuccessResponse<OAuthConnectionSummary[]>>(
      '/tenants/oauth/connections'
    );
    return response.data.data;
  },

  async disconnectOAuth(provider: OAuthProvider): Promise<{ disconnected: true }> {
    const response = await apiClient.delete<ApiSuccessResponse<{ disconnected: true }>>(
      `/tenants/oauth/${encodeURIComponent(provider)}`
    );
    return response.data.data;
  },

  async getUpiConfig(): Promise<TenantUpiConfig> {
    const response = await apiClient.get<ApiSuccessResponse<TenantUpiConfig>>(
      '/tenants/upi-config'
    );
    return response.data.data;
  },

  async updateUpiConfig(payload: UpdateUpiConfigPayload): Promise<TenantUpiConfig> {
    const response = await apiClient.patch<ApiSuccessResponse<TenantUpiConfig>>(
      '/tenants/upi-config',
      payload
    );
    return response.data.data;
  },

  async getWhatsAppConnection(): Promise<WhatsAppConnectionSummary> {
    const response = await apiClient.get<ApiSuccessResponse<WhatsAppConnectionSummary>>(
      '/oauth/whatsapp/status'
    );
    return response.data.data;
  },

  async getWhatsAppConnectUrl(): Promise<{
    authUrl: string;
    authorizationUrl: string;
  }> {
    const response = await apiClient.get<
      ApiSuccessResponse<{ authUrl: string; authorizationUrl: string }>
    >('/oauth/whatsapp/connect');
    return response.data.data;
  },

  async disconnectWhatsApp(): Promise<{ disconnected: true }> {
    const response = await apiClient.post<ApiSuccessResponse<{ disconnected: true }>>(
      '/oauth/whatsapp/disconnect'
    );
    return response.data.data;
  },

  async getOnboardingDraft(): Promise<OnboardingDraftState> {
    const response = await apiClient.get<ApiSuccessResponse<OnboardingDraftState>>(
      '/tenant/onboarding-draft'
    );
    return response.data.data;
  },

  async saveOnboardingDraft(
    payload: SaveOnboardingDraftPayload
  ): Promise<SaveOnboardingDraftResponse> {
    const response = await apiClient.patch<ApiSuccessResponse<SaveOnboardingDraftResponse>>(
      '/tenant/onboarding-draft',
      payload
    );
    return response.data.data;
  },

  async completeOnboarding(
    payload: TenantOnboardingPayload
  ): Promise<TenantOnboardingResult> {
    const response = await apiClient.post<ApiSuccessResponse<TenantOnboardingResult>>(
      '/tenant/onboarding',
      payload,
      { timeout: 45000 }
    );
    return response.data.data;
  },

  async transcribeOnboardingAudio(
    audioUri: string,
    mimeType: string,
    language?: 'ta' | 'en' | 'hi'
  ): Promise<{ transcript: string }> {
    return uploadFileMultipart<{ transcript: string }>({
      path: '/tenant/transcribe',
      fileUri: audioUri,
      fieldName: 'file',
      mimeType: mimeType || 'audio/m4a',
      ...(language ? { parameters: { language } } : {}),
      timeoutMs: 45000
    });
  },

  async polishBusinessDetails(
    payload: PolishBusinessDetailsPayload
  ): Promise<{ polishedText: string }> {
    const response = await apiClient.post<ApiSuccessResponse<{ polishedText: string }>>(
      '/tenant/polish-business-details',
      payload
    );
    return response.data.data;
  },

  async uploadTenantFile(
    fileUri: string,
    mimeType: string
  ): Promise<UploadedTenantFile> {
    return uploadFileMultipart<UploadedTenantFile>({
      path: '/tenants/files/upload',
      fileUri,
      fieldName: 'file',
      mimeType: mimeType || 'application/octet-stream',
      timeoutMs: 60000
    });
  },

  async updateMetaCampaignStatus(
    campaignId: string,
    status: 'ACTIVE' | 'PAUSED'
  ): Promise<{ campaignId: string; status: 'ACTIVE' | 'PAUSED' }> {
    const response = await apiClient.post<
      ApiSuccessResponse<{ campaignId: string; status: 'ACTIVE' | 'PAUSED' }>
    >(`/tenants/meta-ads/campaigns/${encodeURIComponent(campaignId)}/status`, {
      status
    });
    return response.data.data;
  }
};
