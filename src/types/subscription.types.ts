import type { PlanStatus, TenantQuota } from './tenant.types';

export type SubscriptionPaymentProvider = 'DIRECT_UPI';

export type SubscriptionOrderStatus = 'CREATED' | 'PAID' | 'FAILED' | 'EXPIRED';

export type BillingCycle = 'MONTHLY' | 'QUARTERLY' | 'YEARLY';

export interface PlanQuotas {
  leads: number;
  aiReplies: number;
  invoices: number;
  reminders: number;
}

export interface SubscriptionPlan {
  id: string;
  code: string;
  name: string;
  description: string | null;
  billingCycle?: BillingCycle;
  durationDays?: number;
  priceInr?: number;
  priceUsd?: number | null;
  pricePaise: string;
  billingCycleDays: number;
  badgeText?: string | null;
  features?: string[];
  quotasJson?: Partial<PlanQuotas>;
  monthlyLeadScrapeLimit: number;
  monthlyAiReplyLimit: number;
  monthlyVoiceBillLimit: number;
  monthlySmsLimit: number;
  featuresJson: string[];
  isPopular: boolean;
  isActive: boolean;
  sortOrder: number;
}

export interface PlatformSubscriptionOrder {
  id: string;
  tenantId: string;
  planId: string;
  provider: SubscriptionPaymentProvider;
  providerOrderId: string;
  providerPaymentId: string | null;
  checkoutUrl: string;
  amountPaise: string;
  status: SubscriptionOrderStatus;
  paidAt: string | null;
  createdAt: string;
  plan?: {
    id: string;
    code: string;
    name: string;
    billingCycleDays: number;
  };
}

export interface SubscriptionUsageSnapshot {
  periodKey: string;
  leadScrapesUsed: number;
  aiRepliesUsed: number;
  voiceBillsUsed: number;
  smsSentUsed: number;
}

export interface CurrentSubscriptionSummary {
  planStatus: PlanStatus;
  planExpiresAt: string | null;
  currentPlan: SubscriptionPlan | null;
  quota: TenantQuota | null;
  currentUsage: SubscriptionUsageSnapshot;
  recentOrders: PlatformSubscriptionOrder[];
}

export interface CreateCheckoutPayload {
  planId: string;
  provider?: SubscriptionPaymentProvider;
}

export interface CheckoutSessionResult {
  orderId: string;
  checkoutUrl: string;
  amountPaise: string;
  provider: SubscriptionPaymentProvider;
}
