import type { NavigatorScreenParams } from '@react-navigation/native';
import type { AppsScreenParams } from '../screens/apps/AppsScreen';
import type { LeadStatus } from '../types/lead.types';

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
  KnowledgeBase: undefined;
  TenantSkills: undefined;
  SkillDetail: {
    skillId: string;
    title: string;
  };
  AppActivityDetail: {
    appKey: string;
    title: string;
    logoUrl?: string | null;
  };
  AiTasksHub: undefined;
  WorkflowDetail: { workflowId: string; name?: string };
  SubscriptionPlans:
    | {
        orderId?: string;
        status?: string;
      }
    | undefined;
};
