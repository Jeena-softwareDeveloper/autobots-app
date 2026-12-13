import { create } from 'zustand';
import { registerSessionExpiredHandler } from '../services/apiClient';
import { authService } from '../services/authService';
import { profileService } from '../services/profileService';
import { tenantService } from '../services/tenantService';
import { tokenStorage } from '../services/tokenStorage';
import type { Profile } from '../types/auth.types';
import { useThemeStore } from '../theme/themeStore';
import { useTenantStore } from './tenantStore';

function syncThemeFromProfile(profile: Profile | null | undefined): void {
  const theme = profile?.preferredTheme;
  if (theme === 'light' || theme === 'dark' || theme === 'system') {
    if (useThemeStore.getState().mode !== theme) {
      useThemeStore.getState().setMode(theme);
    }
  }
}

export type AuthStatus = 'hydrating' | 'unauthenticated' | 'authenticated';

interface AuthState {
  status: AuthStatus;
  profile: Profile | null;
  hydrateSession: () => Promise<void>;
  setSession: (
    tokens: { accessToken: string; refreshToken: string },
    profile: Profile
  ) => Promise<void>;
  updateProfile: (profile: Profile) => void;
  signOut: () => Promise<void>;
}

export const useAuthStore = create<AuthState>((set) => {
  const clearLocalSession = async (): Promise<void> => {
    await tokenStorage.clearAll();
    useTenantStore.getState().clearTenants();
    set({
      status: 'unauthenticated',
      profile: null
    });
  };

  registerSessionExpiredHandler(clearLocalSession);

  return {
    status: 'hydrating',
    profile: null,

    hydrateSession: async () => {
      set({ status: 'hydrating' });
      try {
        const accessToken = await tokenStorage.getAccessToken();
        const refreshToken = await tokenStorage.getRefreshToken();

        if (!accessToken && !refreshToken) {
          await clearLocalSession();
          return;
        }

        const [profile, tenants, storedTenantId] = await Promise.all([
          profileService.getMe(),
          tenantService.getMyTenants(),
          tokenStorage.getActiveTenantId()
        ]);

        useTenantStore.getState().setTenants(tenants, storedTenantId);
        syncThemeFromProfile(profile);
        set({
          status: 'authenticated',
          profile
        });
      } catch {
        // SecureStore is unavailable on web; storage/network failures must still leave auth.
        await clearLocalSession();
      }
    },

    setSession: async (tokens, profile) => {
      await tokenStorage.setTokens(tokens.accessToken, tokens.refreshToken);
      syncThemeFromProfile(profile);
      set({
        status: 'authenticated',
        profile
      });
    },

    updateProfile: (profile) => {
      set({ profile });
    },

    signOut: async () => {
      await authService.logout().catch(() => undefined);
      await clearLocalSession();
    }
  };
});
