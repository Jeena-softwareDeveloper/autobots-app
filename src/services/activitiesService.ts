import type { ApiSuccessResponse } from '../types/api.types';
import type {
  ActivityMovementFilter,
  BotActivityChannel,
  BotActivityRange,
  BotChannelActivitiesResponse,
  LiveActivitiesResponse
} from '../types/activities.types';
import { apiClient } from './apiClient';

export const activitiesService = {
  async getLiveActivities(
    type: ActivityMovementFilter = 'all'
  ): Promise<LiveActivitiesResponse> {
    const response = await apiClient.get<ApiSuccessResponse<LiveActivitiesResponse>>(
      '/activities/live',
      { params: { type } }
    );
    return response.data.data;
  },

  async getChannelActivities(
    channel: BotActivityChannel,
    range: BotActivityRange = 'all',
    limit = 50
  ): Promise<BotChannelActivitiesResponse> {
    const response = await apiClient.get<
      ApiSuccessResponse<BotChannelActivitiesResponse>
    >(`/activities/channel/${encodeURIComponent(channel)}`, {
      params: { range, limit }
    });
    return response.data.data;
  }
};
