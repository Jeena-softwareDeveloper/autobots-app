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
      '/subscriptions/plans'
    );
    return response.data.data;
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
