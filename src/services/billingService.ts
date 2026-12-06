import { env } from '../config/env';
import type { ApiSuccessResponse, CursorPage } from '../types/api.types';
import type {
  CreateInvoicePayload,
  Invoice,
  ListInvoicesParams,
  VoiceParseDraft
} from '../types/billing.types';
import { apiClient, uploadFileMultipart } from './apiClient';

export const billingService = {
  async parseVoiceAudio(audioUri: string, mimeType: string): Promise<VoiceParseDraft> {
    return uploadFileMultipart<VoiceParseDraft>({
      path: '/billing/voice-parse',
      fileUri: audioUri,
      fieldName: 'file',
      mimeType: mimeType || 'audio/m4a',
      timeoutMs: 45000
    });
  },

  async parseVoiceText(textTranscript: string): Promise<VoiceParseDraft> {
    const response = await apiClient.post<ApiSuccessResponse<VoiceParseDraft>>(
      '/billing/voice-parse',
      { textTranscript },
      { timeout: 35000 }
    );
    return response.data.data;
  },

  async createInvoice(
    payload: CreateInvoicePayload
  ): Promise<{ invoice: Invoice; dispatchJobId: string | null }> {
    const response = await apiClient.post<
      ApiSuccessResponse<{ invoice: Invoice; dispatchJobId: string | null }>
    >('/billing/invoices', payload);
    return response.data.data;
  },

  async listInvoices(params: ListInvoicesParams = {}): Promise<CursorPage<Invoice>> {
    const response = await apiClient.get<ApiSuccessResponse<CursorPage<Invoice>>>(
      '/billing/invoices',
      { params }
    );
    return response.data.data;
  },

  async getInvoice(invoiceId: string): Promise<Invoice> {
    const response = await apiClient.get<ApiSuccessResponse<Invoice>>(
      `/billing/invoices/${encodeURIComponent(invoiceId)}`
    );
    return response.data.data;
  },

  async resendInvoice(invoiceId: string): Promise<{ jobId: string | null }> {
    const response = await apiClient.post<ApiSuccessResponse<{ jobId: string | null }>>(
      `/billing/invoices/${encodeURIComponent(invoiceId)}/send`
    );
    return response.data.data;
  },

  getInvoicePdfUrl(invoiceId: string): string {
    return `${env.API_BASE_URL.replace(/\/+$/, '')}/billing/invoices/${encodeURIComponent(invoiceId)}/pdf`;
  }
};
