import type { NavigatorScreenParams } from '@react-navigation/native';
import type { LeadStatus } from '../types/lead.types';
import type { OAuthProvider } from '../types/tenant.types';

export type AuthStackParamList = {
  Login: undefined;
  EmailLogin: undefined;
  EmailOtpVerify: {
    email: string;
    expiresAt?: string;
  };
};

export type MainTabParamList = {
  HomeTab: undefined;
  ProfileTab: undefined;
  LeadsTab: undefined;
  InboxTab: undefined;
  BillingTab: undefined;
  RecoveryTab: undefined;
};

export type AppStackParamList = {
  MainTabs: NavigatorScreenParams<MainTabParamList> | undefined;
  LeadDiscovery: undefined;
  LeadDetail: { leadId: string };
  ChatDetail: {
    conversationId: string;
    contactName: string;
    contactPhone: string;
    leadStatus: LeadStatus;
  };
  InvoiceDetail: { invoiceId: string };
  ProfileSettings: undefined;
  BotConfig: undefined;
  OAuthConnections:
    | {
        provider?: OAuthProvider;
        status?: string;
      }
    | undefined;
  KnowledgeBase: undefined;
  SubscriptionPlans:
    | {
        orderId?: string;
        status?: string;
      }
    | undefined;
};
