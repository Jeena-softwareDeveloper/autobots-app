import type { InvoiceStatus } from './billing.types';

export type PaymentProvider = 'DIRECT_UPI';

export type PaymentLinkStatus = 'CREATED' | 'PAID' | 'EXPIRED' | 'CANCELLED';

export type RecoveryChannel = 'WHATSAPP' | 'FAST2SMS_DLT';

export type ReminderStage = 'PRE_DUE' | 'DUE_DAY' | 'OVERDUE_1' | 'OVERDUE_2';

export type DueBucket = 'all' | 'due_today' | 'overdue' | 'paid';

export interface PaymentLink {
  id: string;
  provider: PaymentProvider;
  shortUrl: string;
  amountPaise: string;
  status: PaymentLinkStatus;
  paidAt: string | null;
  createdAt: string;
}

export interface RecoveryLog {
  id: string;
  channel: RecoveryChannel;
  reminderStage: ReminderStage;
  deliveryStatus: string;
  sentAt: string;
}

export interface RecoverySummary {
  collectedTodayPaise: string;
  dueTodayPaise: string;
  overdueTotalPaise: string;
  unpaidCount: number;
  overdueCount: number;
}

export interface RecoveryDueItem {
  id: string;
  tenantId: string;
  invoiceNumber: string;
  totalPaise: string;
  dueDate: string;
  status: InvoiceStatus;
  pdfUrl: string | null;
  utrNumber?: string | null;
  paidMarkedAt?: string | null;
  createdAt: string;
  lead: {
    id: string;
    contactName: string;
    contactPhone: string;
    companyName: string | null;
  };
  paymentLinks: PaymentLink[];
}

export interface ListDuesParams {
  cursor?: string;
  limit?: number;
  bucket?: DueBucket;
}
