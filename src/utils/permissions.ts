import {
  getRecordingPermissionsAsync,
  requestRecordingPermissionsAsync
} from 'expo-audio';
import * as Contacts from 'expo-contacts';
import { Linking } from 'react-native';

export interface PermissionResult {
  granted: boolean;
  canAskAgain: boolean;
}

export async function requestMicrophonePermission(): Promise<PermissionResult> {
  const existing = await getRecordingPermissionsAsync();
  if (existing.granted) {
    return { granted: true, canAskAgain: existing.canAskAgain };
  }
  const requested = await requestRecordingPermissionsAsync();
  return {
    granted: requested.granted,
    canAskAgain: requested.canAskAgain
  };
}

export async function requestContactsPermission(): Promise<PermissionResult> {
  const existing = await Contacts.getPermissionsAsync();
  if (existing.granted) {
    return { granted: true, canAskAgain: existing.canAskAgain };
  }
  const requested = await Contacts.requestPermissionsAsync();
  return {
    granted: requested.granted,
    canAskAgain: requested.canAskAgain
  };
}

export async function openDeviceSettings(): Promise<void> {
  await Linking.openSettings();
}
