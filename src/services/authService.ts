import type { ApiSuccessResponse } from '../types/api.types';
import type {
  AuthSessionResult,
  DeviceLookupResult,
  RefreshTokenResult,
  ResendVerifyCodeResult,
  VerifyEmailResult
} from '../types/auth.types';
import { apiClient } from './apiClient';

export const authService = {
  async googleLogin(idToken: string, deviceId?: string): Promise<AuthSessionResult> {
    const response = await apiClient.post<ApiSuccessResponse<AuthSessionResult>>(
      '/auth/google',
      { idToken, ...(deviceId ? { deviceId } : {}) }
    );
    return response.data.data;
  },

  async sendEmailOtp(
    email: string,
    deviceId?: string
  ): Promise<{ sent: boolean; expiresAt: string }> {
    const response = await apiClient.post<
      ApiSuccessResponse<{ sent: boolean; expiresAt: string }>
    >('/auth/email-otp/send', { email, ...(deviceId ? { deviceId } : {}) });
    return response.data.data;
  },

  async verifyEmailOtp(
    email: string,
    code: string,
    deviceId?: string
  ): Promise<AuthSessionResult> {
    const response = await apiClient.post<ApiSuccessResponse<AuthSessionResult>>(
      '/auth/email-otp/verify',
      { email, code, ...(deviceId ? { deviceId } : {}) }
    );
    return response.data.data;
  },

  async deviceLookup(deviceId: string): Promise<DeviceLookupResult> {
    const response = await apiClient.post<ApiSuccessResponse<DeviceLookupResult>>(
      '/auth/device-lookup',
      { deviceId }
    );
    return response.data.data;
  },

  async deviceLogin(payload: {
    deviceId: string;
    email: string;
    deviceToken: string;
  }): Promise<AuthSessionResult> {
    const response = await apiClient.post<ApiSuccessResponse<AuthSessionResult>>(
      '/auth/device-login',
      payload
    );
    return response.data.data;
  },

  async forgetDevice(payload: {
    deviceId: string;
    email?: string;
  }): Promise<{ removed: true }> {
    const response = await apiClient.post<ApiSuccessResponse<{ removed: true }>>(
      '/auth/device-forget',
      payload
    );
    return response.data.data;
  },

  async signup(payload: {
    name: string;
    email: string;
    password: string;
  }): Promise<AuthSessionResult> {
    const response = await apiClient.post<ApiSuccessResponse<AuthSessionResult>>(
      '/auth/signup',
      payload
    );
    return response.data.data;
  },

  async login(payload: {
    email: string;
    password: string;
    deviceId?: string;
  }): Promise<AuthSessionResult> {
    const response = await apiClient.post<ApiSuccessResponse<AuthSessionResult>>(
      '/auth/login',
      payload
    );
    return response.data.data;
  },

  async verifyEmail(code: string): Promise<VerifyEmailResult> {
    const response = await apiClient.post<ApiSuccessResponse<VerifyEmailResult>>(
      '/auth/verify-email',
      { code }
    );
    return response.data.data;
  },

  async resendVerifyCode(): Promise<ResendVerifyCodeResult> {
    const response = await apiClient.post<ApiSuccessResponse<ResendVerifyCodeResult>>(
      '/auth/resend-verify-code'
    );
    return response.data.data;
  },

  async refresh(refreshToken: string): Promise<RefreshTokenResult> {
    const response = await apiClient.post<ApiSuccessResponse<RefreshTokenResult>>(
      '/auth/refresh',
      { refreshToken }
    );
    return response.data.data;
  },

  async logout(): Promise<{ loggedOut: true }> {
    const response = await apiClient.post<ApiSuccessResponse<{ loggedOut: true }>>(
      '/auth/logout'
    );
    return response.data.data;
  }
};
