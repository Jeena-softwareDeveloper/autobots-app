import type { ApiSuccessResponse, CursorPage } from '../types/api.types';
import type {
  ListDuesParams,
  RecoveryDueItem,
  RecoverySummary
} from '../types/recovery.types';
import { apiClient } from './apiClient';

export const recoveryService = {
  async getSummary(): Promise<RecoverySummary> {
    const response = await apiClient.get<ApiSuccessResponse<RecoverySummary>>(
      '/recovery/summary'
    );
    return response.data.data;
  },

  async listDues(params: ListDuesParams = {}): Promise<CursorPage<RecoveryDueItem>> {
    const response = await apiClient.get<ApiSuccessResponse<CursorPage<RecoveryDueItem>>>(
      '/recovery/dues',
      { params }
    );
    return response.data.data;
  },

  async createAndSendPaymentLink(
    invoiceId: string
  ): Promise<{
    jobId: string | null;
    invoiceId: string;
    upiId: string;
    upiUri: string;
    messagePreview: string;
  }> {
    const response = await apiClient.post<
      ApiSuccessResponse<{
        jobId: string | null;
        invoiceId: string;
        upiId: string;
        upiUri: string;
        messagePreview: string;
      }>
    >(`/recovery/invoices/${encodeURIComponent(invoiceId)}/payment-link`, {
      sendNow: true
    });
    return response.data.data;
  },

  async markInvoicePaid(
    invoiceId: string,
    options?: { utrNumber?: string; sendReceipt?: boolean }
  ): Promise<{
    id: string;
    invoiceNumber: string;
    status: string;
    totalPaise: string;
    utrNumber?: string | null;
    paidMarkedAt?: string | null;
    updatedAt: string;
  }> {
    const response = await apiClient.post<
      ApiSuccessResponse<{
        id: string;
        invoiceNumber: string;
        status: string;
        totalPaise: string;
        utrNumber?: string | null;
        paidMarkedAt?: string | null;
        updatedAt: string;
      }>
    >(`/recovery/${encodeURIComponent(invoiceId)}/mark-paid`, options ?? {});
    return response.data.data;
  }
};
