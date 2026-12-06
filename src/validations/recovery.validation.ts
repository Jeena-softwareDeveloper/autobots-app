import { z } from 'zod';

export const createPaymentLinkSchema = z.object({
  sendNow: z.boolean().default(true)
});

export const upiConfigSchema = z.object({
  upiId: z
    .string()
    .trim()
    .regex(
      /^[a-zA-Z0-9.\-_]{2,256}@[a-zA-Z]{2,64}$/,
      'Enter a valid UPI ID (e.g. business@okaxis)'
    ),
  upiPayeeName: z.string().trim().min(2).max(120).optional()
});
