import * as SecureStore from 'expo-secure-store';

const KEYS = {
  ACCESS_TOKEN: 'jeenora_access_token',
  REFRESH_TOKEN: 'jeenora_refresh_token',
  ACTIVE_TENANT_ID: 'jeenora_active_tenant_id'
} as const;

export const tokenStorage = {
  async getAccessToken(): Promise<string | null> {
    return SecureStore.getItemAsync(KEYS.ACCESS_TOKEN);
  },

  async setAccessToken(token: string): Promise<void> {
    await SecureStore.setItemAsync(KEYS.ACCESS_TOKEN, token);
  },

  async getRefreshToken(): Promise<string | null> {
    return SecureStore.getItemAsync(KEYS.REFRESH_TOKEN);
  },

  async setRefreshToken(token: string): Promise<void> {
    await SecureStore.setItemAsync(KEYS.REFRESH_TOKEN, token);
  },

  async setTokens(accessToken: string, refreshToken: string): Promise<void> {
    await Promise.all([
      SecureStore.setItemAsync(KEYS.ACCESS_TOKEN, accessToken),
      SecureStore.setItemAsync(KEYS.REFRESH_TOKEN, refreshToken)
    ]);
  },

  async getActiveTenantId(): Promise<string | null> {
    return SecureStore.getItemAsync(KEYS.ACTIVE_TENANT_ID);
  },

  async setActiveTenantId(tenantId: string): Promise<void> {
    await SecureStore.setItemAsync(KEYS.ACTIVE_TENANT_ID, tenantId);
  },

  async clearActiveTenantId(): Promise<void> {
    await SecureStore.deleteItemAsync(KEYS.ACTIVE_TENANT_ID);
  },

  async clearAll(): Promise<void> {
    await Promise.all([
      SecureStore.deleteItemAsync(KEYS.ACCESS_TOKEN),
      SecureStore.deleteItemAsync(KEYS.REFRESH_TOKEN),
      SecureStore.deleteItemAsync(KEYS.ACTIVE_TENANT_ID)
    ]);
  }
};
