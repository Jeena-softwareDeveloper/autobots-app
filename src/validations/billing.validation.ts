import { z } from 'zod';
import { indianPhoneSchema } from './auth.validation';

export const voiceTextParseSchema = z.object({
  textTranscript: z.string().trim().min(2, 'Speak or enter billing details').max(10000)
});

export const invoiceItemSchema = z.object({
  itemName: z.string().trim().min(1, 'Item name is required').max(200),
  quantity: z.coerce.number().positive('Quantity must be greater than 0').max(1000000),
  unitPricePaise: z.string().regex(/^\d+$/, 'Invalid unit price'),
  taxRateBps: z.coerce.number().int().min(0).max(5000)
});

export const createInvoiceSchema = z
  .object({
    leadId: z.string().uuid().optional(),
    customer: z
      .object({
        contactName: z.string().trim().min(1, 'Customer name is required').max(160),
        contactPhone: indianPhoneSchema
      })
      .optional(),
    dueDate: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, 'Due date must be YYYY-MM-DD'),
    items: z.array(invoiceItemSchema).min(1, 'At least one item is required').max(100),
    sourceType: z.enum(['VOICE_AI', 'MANUAL']),
    rawVoiceTranscript: z.string().trim().max(10000).optional(),
    sendImmediately: z.boolean()
  })
  .refine((data) => Boolean(data.leadId) || Boolean(data.customer), {
    message: 'Select a customer or provide customer details'
  });
