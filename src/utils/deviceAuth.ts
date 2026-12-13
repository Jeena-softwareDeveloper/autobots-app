import { requireOptionalNativeModule } from 'expo';
import * as SecureStore from 'expo-secure-store';
import { Platform } from 'react-native';

const KEYS = {
  DEVICE_ID: 'jeenora_device_unique_id',
  LAST_ACCOUNT: 'jeenora_last_account_meta'
} as const;

export interface LastAccountRecord {
  email: string;
  name: string;
  avatarInitials: string;
  provider: 'google' | 'email';
  deviceToken?: string;
}

type ExpoApplicationModule = {
  getAndroidId?: () => string;
  getIosIdForVendorAsync?: () => Promise<string | null>;
};

function generateUuidV4(): string {
  return 'xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx'.replace(/[xy]/g, (char) => {
    const rand = Math.floor(Math.random() * 16);
    const val = char === 'x' ? rand : (rand & 0x3) | 0x8;
    return val.toString(16);
  });
}

export function buildAvatarInitials(name: string, email: string): string {
  const cleaned = name.trim();
  if (cleaned.length >= 2) {
    const parts = cleaned.split(/\s+/);
    if (parts.length >= 2 && parts[0] && parts[1]) {
      return `${parts[0][0]}${parts[1][0]}`.toUpperCase();
    }
    return cleaned.slice(0, 2).toUpperCase();
  }
  return email.slice(0, 2).toUpperCase() || 'JA';
}

function getApplicationModule(): ExpoApplicationModule | null {
  try {
    return requireOptionalNativeModule<ExpoApplicationModule>('ExpoApplication');
  } catch {
    return null;
  }
}

export async function getOrCreateDeviceId(): Promise<string> {
  // Expo Go / outdated APKs may not ship ExpoApplication — never crash login on that.
  const Application = getApplicationModule();
  try {
    if (Application && Platform.OS === 'android') {
      const androidId = Application.getAndroidId?.();
      if (androidId && androidId.length >= 4) {
        return `android:${androidId}`;
      }
    } else if (Application && Platform.OS === 'ios') {
      const iosId = await Application.getIosIdForVendorAsync?.().catch(() => null);
      if (iosId && iosId.length >= 4) {
        return `ios:${iosId}`;
      }
    }
  } catch {
    // Fall through to SecureStore / generated id.
  }

  const existing = await SecureStore.getItemAsync(KEYS.DEVICE_ID).catch(() => null);
  if (existing && existing.length >= 8) {
    return existing;
  }
  const created = generateUuidV4();
  await SecureStore.setItemAsync(KEYS.DEVICE_ID, created).catch(() => undefined);
  return created;
}

export async function getLastAccount(): Promise<LastAccountRecord | null> {
  try {
    const raw = await SecureStore.getItemAsync(KEYS.LAST_ACCOUNT);
    if (!raw) {
      return null;
    }
    const parsed = JSON.parse(raw) as Partial<LastAccountRecord>;
    if (!parsed.email || !parsed.provider) {
      return null;
    }
    return {
      email: parsed.email.toLowerCase(),
      name: parsed.name || parsed.email.split('@')[0] || 'User',
      avatarInitials:
        parsed.avatarInitials || buildAvatarInitials(parsed.name || '', parsed.email),
      provider: parsed.provider === 'google' ? 'google' : 'email',
      ...(parsed.deviceToken ? { deviceToken: parsed.deviceToken } : {})
    };
  } catch {
    return null;
  }
}

export async function saveLastAccount(record: LastAccountRecord): Promise<void> {
  await SecureStore.setItemAsync(
    KEYS.LAST_ACCOUNT,
    JSON.stringify({
      ...record,
      email: record.email.toLowerCase()
    })
  ).catch(() => undefined);
}

export async function clearLastAccount(): Promise<void> {
  await SecureStore.deleteItemAsync(KEYS.LAST_ACCOUNT).catch(() => undefined);
}
