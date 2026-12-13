import AsyncStorage from '@react-native-async-storage/async-storage';
import * as SecureStore from 'expo-secure-store';
import { Platform } from 'react-native';

const KEYS = {
  ACCESS_TOKEN: 'jeenora_access_token',
  REFRESH_TOKEN: 'jeenora_refresh_token',
  ACTIVE_TENANT_ID: 'jeenora_active_tenant_id'
} as const;

const useSecureStore = Platform.OS !== 'web';

async function getItem(key: string): Promise<string | null> {
  if (useSecureStore) {
    return SecureStore.getItemAsync(key);
  }
  return AsyncStorage.getItem(key);
}

async function setItem(key: string, value: string): Promise<void> {
  if (useSecureStore) {
    await SecureStore.setItemAsync(key, value);
    return;
  }
  await AsyncStorage.setItem(key, value);
}

async function deleteItem(key: string): Promise<void> {
  if (useSecureStore) {
    await SecureStore.deleteItemAsync(key);
    return;
  }
  await AsyncStorage.removeItem(key);
}

export const tokenStorage = {
  async getAccessToken(): Promise<string | null> {
    return getItem(KEYS.ACCESS_TOKEN);
  },

  async setAccessToken(token: string): Promise<void> {
    await setItem(KEYS.ACCESS_TOKEN, token);
  },

  async getRefreshToken(): Promise<string | null> {
    return getItem(KEYS.REFRESH_TOKEN);
  },

  async setRefreshToken(token: string): Promise<void> {
    await setItem(KEYS.REFRESH_TOKEN, token);
  },

  async setTokens(accessToken: string, refreshToken: string): Promise<void> {
    await Promise.all([
      setItem(KEYS.ACCESS_TOKEN, accessToken),
      setItem(KEYS.REFRESH_TOKEN, refreshToken)
    ]);
  },

  async getActiveTenantId(): Promise<string | null> {
    return getItem(KEYS.ACTIVE_TENANT_ID);
  },

  async setActiveTenantId(tenantId: string): Promise<void> {
    await setItem(KEYS.ACTIVE_TENANT_ID, tenantId);
  },

  async clearActiveTenantId(): Promise<void> {
    await deleteItem(KEYS.ACTIVE_TENANT_ID);
  },

  async clearAll(): Promise<void> {
    await Promise.all([
      deleteItem(KEYS.ACCESS_TOKEN),
      deleteItem(KEYS.REFRESH_TOKEN),
      deleteItem(KEYS.ACTIVE_TENANT_ID)
    ]);
  }
};
