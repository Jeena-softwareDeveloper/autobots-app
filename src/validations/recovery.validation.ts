import { z } from 'zod';

export const createPaymentLinkSchema = z.object({
  sendNow: z.boolean().default(true)
});

export const UPI_ID_PATTERN = /^[a-zA-Z0-9.\-_]{2,256}@[a-zA-Z]{2,64}$/;
export const IFSC_CODE_PATTERN = /^[A-Z]{4}0[A-Z0-9]{6}$/;
export const BANK_ACCOUNT_PATTERN = /^\d{6,20}$/;

export const bankDetailsSchema = z.object({
  bankAccountHolder: z
    .string()
    .trim()
    .min(2, 'Enter account holder name')
    .max(120)
    .optional(),
  bankName: z.string().trim().min(2, 'Enter bank name').max(120).optional(),
  bankAccountNumber: z
    .string()
    .trim()
    .regex(BANK_ACCOUNT_PATTERN, 'Enter a valid account number (6-20 digits)')
    .optional(),
  bankIfscCode: z
    .string()
    .trim()
    .toUpperCase()
    .regex(IFSC_CODE_PATTERN, 'Enter valid 11-char IFSC (e.g. SBIN0001234)')
    .optional()
});

export const upiConfigSchema = z
  .object({
    upiId: z
      .string()
      .trim()
      .regex(UPI_ID_PATTERN, 'Enter a valid UPI ID (e.g. business@okaxis)')
      .optional()
      .or(z.literal('')),
    upiPayeeName: z.string().trim().min(2).max(120).optional().or(z.literal('')),
    bankAccountHolder: z.string().trim().min(2).max(120).optional().or(z.literal('')),
    bankName: z.string().trim().min(2).max(120).optional().or(z.literal('')),
    bankAccountNumber: z
      .string()
      .trim()
      .regex(BANK_ACCOUNT_PATTERN, 'Enter a valid account number (6-20 digits)')
      .optional()
      .or(z.literal('')),
    bankIfscCode: z
      .string()
      .trim()
      .toUpperCase()
      .regex(IFSC_CODE_PATTERN, 'Enter valid 11-char IFSC (e.g. SBIN0001234)')
      .optional()
      .or(z.literal(''))
  })
  .refine(
    (data) =>
      Boolean(data.upiId?.trim()) ||
      Boolean(data.bankAccountNumber?.trim()) ||
      Boolean(data.bankIfscCode?.trim()) ||
      Boolean(data.bankName?.trim()) ||
      Boolean(data.bankAccountHolder?.trim()),
    {
      message: 'Enter a UPI ID or bank account details'
    }
  );
