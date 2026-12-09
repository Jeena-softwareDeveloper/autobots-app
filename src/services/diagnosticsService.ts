import type { ApiSuccessResponse } from '../types/api.types';
import { apiClient } from './apiClient';

export type DiagnosticFixAction = 'RECONNECT' | 'RETRY' | 'FIX_ACTION';

export interface DiagnosticIssue {
  kind: 'PIECE_LOAD' | 'INTEGRATION' | 'AUTOMATION';
  appKey: string | null;
  actionKey: string | null;
  ruleId: string | null;
  code: string;
  message: string;
  hint: string;
  fixAction: DiagnosticFixAction;
}

export interface DiagnosticsReport {
  generatedAt: string;
  scope: { tenantId: string | null };
  queueReady: boolean;
  pieces: {
    total: number;
    loaded: number;
    failed: Array<{ appKey: string; moduleFile: string; error: string }>;
  };
  integrations: Array<{
    appKey: string;
    displayName: string;
    status: string;
    expiresAt: string | null;
    refreshed: boolean;
    pingActionKey: string | null;
    healthy: boolean;
    errorCode: string | null;
    errorMessage: string | null;
  }>;
  automations: Array<{
    id: string;
    tenantId: string;
    name: string;
    appKey: string;
    actionKey: string;
    isActive: boolean;
    healthy: boolean;
    nextRunAt: string | null;
    lastError: string | null;
    problems: string[];
  }>;
  issues: DiagnosticIssue[];
  summary: {
    pass: boolean;
    piecesPass: boolean;
    integrationsPass: boolean;
    automationsPass: boolean;
    okCount: number;
    failCount: number;
  };
}

export const diagnosticsService = {
  async getHealth(options?: { refresh?: boolean; ping?: boolean }): Promise<DiagnosticsReport> {
    const params = new URLSearchParams();
    if (options?.refresh) {
      params.set('refresh', 'true');
    }
    if (options?.ping === false) {
      params.set('ping', 'false');
    }
    const suffix = params.toString() ? `?${params.toString()}` : '';
    const response = await apiClient.get<ApiSuccessResponse<DiagnosticsReport>>(
      `/diagnostics/health${suffix}`
    );
    return response.data.data;
  }
};
