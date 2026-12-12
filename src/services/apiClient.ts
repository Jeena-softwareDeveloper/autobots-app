import axios, {
  AxiosError,
  type AxiosInstance,
  type InternalAxiosRequestConfig
} from 'axios';
import { File, UploadTask, UploadType } from 'expo-file-system';
import { env } from '../config/env';
import { useTenantStore } from '../store/tenantStore';
import { useToastStore } from '../store/toastStore';
import type {
  ApiErrorResponse,
  ApiSuccessResponse,
  NormalizedApiError
} from '../types/api.types';
import type { RefreshTokenResult } from '../types/auth.types';
import { tokenStorage } from './tokenStorage';

interface RetriableRequestConfig extends InternalAxiosRequestConfig {
  _retry?: boolean;
}

export class ApiClientError extends Error implements NormalizedApiError {
  public readonly statusCode: number;
  public readonly code: string;
  public readonly details?: unknown;

  constructor(statusCode: number, code: string, message: string, details?: unknown) {
    super(message);
    this.name = 'ApiClientError';
    this.statusCode = statusCode;
    this.code = code;
    this.details = details;
  }
}

let sessionExpiredHandler: (() => Promise<void> | void) | null = null;
let refreshPromise: Promise<string | null> | null = null;

export function registerSessionExpiredHandler(
  handler: () => Promise<void> | void
): void {
  sessionExpiredHandler = handler;
}

async function performSingleFlightRefresh(): Promise<string | null> {
  if (refreshPromise) {
    return refreshPromise;
  }

  refreshPromise = (async () => {
    const refreshToken = await tokenStorage.getRefreshToken();
    if (!refreshToken) {
      return null;
    }

    try {
      const response = await axios.post<ApiSuccessResponse<RefreshTokenResult>>(
        `${env.API_BASE_URL.replace(/\/+$/, '')}/auth/refresh`,
        { refreshToken },
        { timeout: 15000 }
      );
      const nextAccessToken = response.data.data.accessToken;
      await tokenStorage.setAccessToken(nextAccessToken);
      return nextAccessToken;
    } catch {
      return null;
    } finally {
      refreshPromise = null;
    }
  })();

  return refreshPromise;
}

function normalizeAxiosError(error: AxiosError<ApiErrorResponse>): ApiClientError {
  const statusCode = error.response?.status ?? 0;
  const serverError = error.response?.data?.error;
  const isTimeout =
    statusCode === 0 &&
    (error.code === 'ECONNABORTED' || /timeout/i.test(error.message));
  // Proxy errors carry an HTML body, not our JSON error, so give them a readable message.
  const isGatewayError = !serverError && (statusCode === 502 || statusCode === 503 || statusCode === 504);
  const code =
    serverError?.code ??
    (isTimeout
      ? 'TIMEOUT_ERROR'
      : isGatewayError
        ? 'GATEWAY_ERROR'
        : statusCode === 0
          ? 'NETWORK_ERROR'
          : 'HTTP_ERROR');
  const message =
    serverError?.message ??
    (isTimeout
      ? 'Server took too long to respond. Please try again.'
      : isGatewayError
        ? 'Your AI Assistant is busy or restarting right now. Please try again in a moment.'
        : statusCode === 0
          ? 'Unable to connect to server. Please check your internet connection.'
          : error.message);

  return new ApiClientError(statusCode, code, message, serverError?.details);
}

export const apiClient: AxiosInstance = axios.create({
  baseURL: env.API_BASE_URL.replace(/\/+$/, ''),
  timeout: 20000,
  // Chat PDF/image base64 payloads can exceed Axios defaults (~10mb).
  maxBodyLength: 20 * 1024 * 1024,
  maxContentLength: 20 * 1024 * 1024,
  headers: {
    Accept: 'application/json'
  }
});

apiClient.interceptors.request.use(async (config) => {
  const [accessToken, storedTenantId] = await Promise.all([
    tokenStorage.getAccessToken(),
    tokenStorage.getActiveTenantId()
  ]);
  const activeTenantId = useTenantStore.getState().activeTenantId ?? storedTenantId;

  if (accessToken) {
    config.headers.set('Authorization', `Bearer ${accessToken}`);
  }
  if (activeTenantId) {
    config.headers.set('x-tenant-id', activeTenantId);
  }

  return config;
});

apiClient.interceptors.response.use(
  (response) => response,
  async (rawError: unknown) => {
    if (!axios.isAxiosError<ApiErrorResponse>(rawError)) {
      return Promise.reject(rawError);
    }

    const originalRequest = rawError.config as RetriableRequestConfig | undefined;
    const status = rawError.response?.status;
    const errorCode = rawError.response?.data?.error?.code;

    if (
      status === 401 &&
      originalRequest &&
      !originalRequest._retry &&
      !originalRequest.url?.includes('/auth/refresh') &&
      !originalRequest.url?.includes('/auth/verify-otp')
    ) {
      originalRequest._retry = true;
      const newToken = await performSingleFlightRefresh();
      if (newToken) {
        originalRequest.headers.set('Authorization', `Bearer ${newToken}`);
        return apiClient(originalRequest);
      }

      await tokenStorage.clearAll();
      if (sessionExpiredHandler) {
        await sessionExpiredHandler();
      }
      return Promise.reject(normalizeAxiosError(rawError));
    }

    const normalized = normalizeAxiosError(rawError);

    if (status === 402 && errorCode === 'TENANT_PLAN_INACTIVE') {
      useTenantStore.getState().setPlanLocked(true);
      useToastStore.getState().showToast({
        type: 'warning',
        message: normalized.message || 'Workspace plan is inactive or expired.'
      });
    } else if (status === 429 && errorCode === 'QUOTA_EXCEEDED') {
      useToastStore.getState().showToast({
        type: 'warning',
        message: normalized.message || 'Monthly AI bot quota limit reached.'
      });
    }

    return Promise.reject(normalized);
  }
);

export interface MultipartFileUploadOptions {
  path: string;
  fileUri: string;
  fieldName?: string;
  mimeType?: string;
  parameters?: Record<string, string>;
  timeoutMs?: number;
}

function normalizeUploadFileUri(rawUri: string): string {
  if (/^(file|content):\/\//i.test(rawUri)) {
    return rawUri;
  }
  return rawUri.startsWith('/') ? `file://${rawUri}` : `file:///${rawUri}`;
}

export async function uploadFileMultipart<T>(
  options: MultipartFileUploadOptions
): Promise<T> {
  const baseUrl = env.API_BASE_URL.replace(/\/+$/, '');
  const normalizedPath = options.path.startsWith('/') ? options.path : `/${options.path}`;
  const url = `${baseUrl}${normalizedPath}`;
  const timeoutMs = options.timeoutMs ?? 45000;
  const file = new File(normalizeUploadFileUri(options.fileUri));

  const sendWithToken = async (
    accessToken: string | null
  ): Promise<{ status: number; body: string }> => {
    const storedTenantId = await tokenStorage.getActiveTenantId();
    const activeTenantId = useTenantStore.getState().activeTenantId ?? storedTenantId;
    const headers: Record<string, string> = {
      Accept: 'application/json'
    };
    if (accessToken) {
      headers['Authorization'] = `Bearer ${accessToken}`;
    }
    if (activeTenantId) {
      headers['x-tenant-id'] = activeTenantId;
    }

    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), timeoutMs);
    const task = new UploadTask(file, url, {
      httpMethod: 'POST',
      uploadType: UploadType.MULTIPART,
      fieldName: options.fieldName ?? 'file',
      mimeType: options.mimeType ?? 'audio/m4a',
      headers,
      parameters: options.parameters,
      signal: controller.signal
    });

    try {
      const result = await task.uploadAsync();
      return {
        status: result.status,
        body: result.body
      };
    } catch (error) {
      if (controller.signal.aborted) {
        throw new ApiClientError(
          0,
          'TIMEOUT',
          'Voice upload timed out. Please try again.'
        );
      }
      throw new ApiClientError(
        0,
        'NETWORK_ERROR',
        error instanceof Error
          ? error.message
          : 'Unable to upload audio to server.'
      );
    } finally {
      clearTimeout(timer);
      task.release();
    }
  };

  let token = await tokenStorage.getAccessToken();
  let response = await sendWithToken(token);

  if (response.status === 401) {
    const refreshed = await performSingleFlightRefresh();
    if (refreshed) {
      token = refreshed;
      response = await sendWithToken(token);
    } else {
      await tokenStorage.clearAll();
      if (sessionExpiredHandler) {
        await sessionExpiredHandler();
      }
      throw new ApiClientError(401, 'UNAUTHORIZED', 'Session expired. Please sign in again.');
    }
  }

  let parsed: ApiSuccessResponse<T> | ApiErrorResponse | null = null;
  if (response.body) {
    try {
      parsed = JSON.parse(response.body) as ApiSuccessResponse<T> | ApiErrorResponse;
    } catch {
      parsed = null;
    }
  }

  if (response.status < 200 || response.status >= 300) {
    const errPayload = parsed && 'error' in parsed ? parsed.error : undefined;
    throw new ApiClientError(
      response.status,
      errPayload?.code ?? 'HTTP_ERROR',
      errPayload?.message ?? `Request failed with status ${response.status}`,
      errPayload?.details
    );
  }

  if (!parsed || !('data' in parsed)) {
    throw new ApiClientError(
      response.status,
      'INVALID_RESPONSE',
      'Server returned unexpected response'
    );
  }

  return parsed.data;
}
