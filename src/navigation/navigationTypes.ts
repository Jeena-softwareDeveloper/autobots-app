import type { NavigatorScreenParams } from '@react-navigation/native';
import type { AppsScreenParams } from '../screens/apps/AppsScreen';
import type { BotActivityChannel } from '../types/activities.types';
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

export type CustomersSegment = 'leads' | 'inbox';
export type MoneySegment = 'billing' | 'recovery';

export type MainTabParamList = {
  HomeTab: undefined;
  CustomersTab: { segment?: CustomersSegment } | undefined;
  MoneyTab: { segment?: MoneySegment } | undefined;
  AppsTab: AppsScreenParams | undefined;
  ActivitiesTab: undefined;
  ProfileTab: undefined;
};

export type AppStackParamList = {
  MainTabs: NavigatorScreenParams<MainTabParamList> | undefined;
  Apps: AppsScreenParams | undefined;
  BusinessInbox: undefined;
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
  BusinessProfile: undefined;
  BotConfig: undefined;
  OAuthConnections:
    | {
        provider?: OAuthProvider;
        status?: string;
      }
    | undefined;
  KnowledgeBase: undefined;
  TenantSkills: undefined;
  SkillDetail: {
    skillId: string;
    title: string;
  };
  BotActivityDetail: {
    channel: BotActivityChannel;
    title: string;
  };
  SubscriptionPlans:
    | {
        orderId?: string;
        status?: string;
      }
    | undefined;
};
