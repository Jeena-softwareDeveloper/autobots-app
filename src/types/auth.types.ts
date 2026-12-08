import type { ThemeMode } from '../theme/themePalette';

export type PlatformRole = 'USER' | 'SUPER_ADMIN';

export type PreferredLanguage = 'auto' | 'ta' | 'en' | 'hi' | 'te' | 'kn' | 'ml';

export interface Profile {
  id: string;
  fullName: string;
  phone: string | null;
  email: string | null;
  emailVerified: boolean;
  avatarUrl: string | null;
  preferredLanguage: PreferredLanguage;
  preferredTheme?: ThemeMode;
  platformRole: PlatformRole;
  isActive: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface AuthSessionResult {
  accessToken: string;
  refreshToken: string;
  deviceToken?: string;
  profile: Profile;
  tenants: import('./tenant.types').TenantSummary[];
}

export type DeviceLookupResult =
  | {
      hasTrustedAccount: true;
      email: string;
      name: string;
      provider: 'google' | 'email';
    }
  | {
      hasTrustedAccount: false;
    };

export interface VerifyEmailResult {
  emailVerified: boolean;
  profile: Profile;
}

export interface ResendVerifyCodeResult {
  sent: boolean;
  alreadyVerified?: boolean;
  expiresAt?: string;
}

export interface RefreshTokenResult {
  accessToken: string;
}

export interface UpdateProfilePayload {
  fullName?: string;
  email?: string | null;
  avatarUrl?: string | null;
  preferredLanguage?: PreferredLanguage;
  preferredTheme?: ThemeMode;
}
