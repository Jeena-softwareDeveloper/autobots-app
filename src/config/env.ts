import { z } from 'zod';

const envSchema = z.object({
  API_BASE_URL: z.string().url(),
  APP_SCHEME: z.string().min(1),
  GOOGLE_CLIENT_ID: z.string().min(1).optional()
});

const rawEnv = {
  API_BASE_URL:
    process.env['EXPO_PUBLIC_API_BASE_URL'] ?? 'https://api.jeenora.com/api/v1',
  APP_SCHEME: process.env['EXPO_PUBLIC_APP_SCHEME'] ?? 'jeenora',
  GOOGLE_CLIENT_ID: process.env['EXPO_PUBLIC_GOOGLE_CLIENT_ID'] || undefined
};

const parsed = envSchema.safeParse(rawEnv);

if (!parsed.success) {
  throw new Error('Invalid mobile environment configuration');
}

export const env = parsed.data;
