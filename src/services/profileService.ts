import type { ApiSuccessResponse } from '../types/api.types';
import type { Profile, UpdateProfilePayload } from '../types/auth.types';
import { apiClient } from './apiClient';

export const profileService = {
  async getMe(): Promise<Profile> {
    const response = await apiClient.get<ApiSuccessResponse<Profile>>('/profiles/me');
    return response.data.data;
  },

  async updateMe(payload: UpdateProfilePayload): Promise<Profile> {
    const response = await apiClient.patch<ApiSuccessResponse<Profile>>(
      '/profiles/me',
      payload
    );
    return response.data.data;
  }
};
