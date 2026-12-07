import type { ApiSuccessResponse } from '../types/api.types';
import type {
  CheckoutSessionResult,
  CreateCheckoutPayload,
  CurrentSubscriptionSummary,
  SubscriptionPlan
} from '../types/subscription.types';
import { apiClient } from './apiClient';

export const subscriptionService = {
  async getActivePlans(): Promise<SubscriptionPlan[]> {
    const response = await apiClient.get<ApiSuccessResponse<SubscriptionPlan[]>>(
      '/plans'
    );
    const list = response.data?.data;
    if (!Array.isArray(list)) {
      throw new Error('Unexpected response while loading plans');
    }
    return [...list]
      .filter((plan) => plan.isActive !== false)
      .sort((a, b) => a.sortOrder - b.sortOrder);
  },

  async getCurrentSubscription(): Promise<CurrentSubscriptionSummary> {
    const response = await apiClient.get<
      ApiSuccessResponse<CurrentSubscriptionSummary>
    >('/subscriptions/current');
    return response.data.data;
  },

  async createCheckout(
    payload: CreateCheckoutPayload
  ): Promise<CheckoutSessionResult> {
    const response = await apiClient.post<
      ApiSuccessResponse<CheckoutSessionResult>
    >('/subscriptions/checkout', payload);
    return response.data.data;
  }
};
