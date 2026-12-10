import { z } from 'zod';
import { indianPhoneSchema } from './auth.validation';

export const discoverLeadsSchema = z.object({
  category: z.string().trim().min(2, 'Category is required').max(120),
  city: z.string().trim().min(2, 'City is required').max(120),
  limit: z.coerce.number().int().min(1).max(50).default(20)
});

export const captureLeadSchema = z.object({
  phone: indianPhoneSchema,
  name: z.string().trim().max(160).optional(),
  notes: z.string().trim().max(1000).optional(),
  source: z.enum(['CALL', 'MANUAL', 'CHAT']).default('CALL')
});

export const createLeadSchema = z.object({
  contactName: z.string().trim().min(1, 'Contact name is required').max(160),
  contactPhone: indianPhoneSchema,
  companyName: z.string().trim().max(160).optional(),
  city: z.string().trim().max(120).optional()
});

export const updateLeadSchema = z.object({
  status: z
    .enum([
      'NEW',
      'AI_CHATTING',
      'HOT',
      'QUALIFIED',
      'FOLLOW_UP',
      'CONVERTED',
      'WON',
      'LOST'
    ])
    .optional(),
  aiAutoReply: z.boolean().optional(),
  contactName: z.string().trim().min(1).max(160).optional(),
  companyName: z.string().trim().max(160).nullable().optional(),
  city: z.string().trim().max(120).nullable().optional()
});
