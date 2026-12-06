export type InvoiceStatus =
  | 'DRAFT'
  | 'SENT'
  | 'PARTIALLY_PAID'
  | 'PAID'
  | 'OVERDUE'
  | 'CANCELLED';

export type InvoiceSourceType = 'VOICE_AI' | 'MANUAL';

export interface InvoiceItem {
  id?: string;
  itemName: string;
  quantity: string | number;
  unitPricePaise: string;
  taxRateBps: number;
  lineTotalPaise: string;
}

export interface VoiceParseDraftItem {
  itemName: string;
  quantity: number;
  unitPricePaise: string;
  taxRateBps: number;
  lineSubtotalPaise: string;
  lineTaxPaise: string;
  lineTotalPaise: string;
}

export interface VoiceParseDraft {
  rawVoiceTranscript: string;
  matchedLeadId: string | null;
  matchedLead: {
    id: string;
    contactName: string;
    contactPhone: string;
  } | null;
  customer: {
    contactName: string;
    contactPhone: string | null;
  };
  dueDate: string;
  items: VoiceParseDraftItem[];
  subtotalPaise: string;
  taxPaise: string;
  totalPaise: string;
}

export interface Invoice {
  id: string;
  tenantId: string;
  invoiceNumber: string;
  subtotalPaise: string;
  taxPaise: string;
  totalPaise: string;
  dueDate: string;
  pdfUrl: string | null;
  status: InvoiceStatus;
  sourceType: InvoiceSourceType;
  rawVoiceTranscript?: string | null;
  createdAt: string;
  updatedAt: string;
  lead: {
    id: string;
    contactName: string;
    contactPhone: string;
    companyName: string | null;
  };
  createdByProfile: {
    id: string;
    fullName: string;
  };
  items?: InvoiceItem[];
  paymentLinks?: import('./recovery.types').PaymentLink[];
  recoveryLogs?: import('./recovery.types').RecoveryLog[];
}

export interface CreateInvoicePayload {
  leadId?: string;
  customer?: {
    contactName: string;
    contactPhone: string;
  };
  dueDate: string;
  items: Array<{
    itemName: string;
    quantity: number;
    unitPricePaise: string;
    taxRateBps: number;
  }>;
  sourceType: InvoiceSourceType;
  rawVoiceTranscript?: string;
  sendImmediately: boolean;
}

export interface ListInvoicesParams {
  cursor?: string;
  limit?: number;
  status?: InvoiceStatus;
  leadId?: string;
}
