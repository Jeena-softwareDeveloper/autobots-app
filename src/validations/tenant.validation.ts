import { z } from 'zod';

const GSTIN_REGEX = /^[0-9]{2}[A-Z]{5}[0-9]{4}[A-Z]{1}[1-9A-Z]{1}Z[0-9A-Z]{1}$/;

export const createTenantSchema = z.object({
  businessName: z.string().trim().min(2, 'Business name is required').max(160),
  gstin: z
    .string()
    .trim()
    .toUpperCase()
    .regex(GSTIN_REGEX, 'Invalid GSTIN format')
    .optional()
    .or(z.literal('')),
  businessAddress: z.string().trim().min(5).max(500).optional().or(z.literal('')),
  businessCategory: z.string().trim().min(2, 'Business category is required').max(100)
});

export const updateBotConfigSchema = z.object({
  autoOutreachEnabled: z.boolean().optional(),
  aiCloserEnabled: z.boolean().optional(),
  autoRecoveryEnabled: z.boolean().optional(),
  aiSystemTone: z.string().trim().min(2).max(100).optional(),
  reminderDaysBefore: z.number().int().min(0).max(30).optional()
});

export const createKnowledgeDocumentSchema = z.object({
  title: z.string().trim().min(2, 'Title is required').max(200),
  docType: z.enum(['CATALOG', 'PRICE_LIST', 'FAQ', 'POLICY']),
  rawContent: z.string().trim().min(10, 'Document content is too short').max(500000)
});
