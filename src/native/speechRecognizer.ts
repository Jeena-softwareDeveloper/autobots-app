import { requireOptionalNativeModule } from 'expo';
import type { ExpoSpeechRecognitionModuleType } from 'expo-speech-recognition/build/ExpoSpeechRecognitionModule.types';

let cachedModule: ExpoSpeechRecognitionModuleType | null | undefined;

export function getSpeechRecognitionModule(): ExpoSpeechRecognitionModuleType | null {
  if (cachedModule !== undefined) {
    return cachedModule;
  }

  try {
    const native =
      requireOptionalNativeModule<ExpoSpeechRecognitionModuleType>('ExpoSpeechRecognition');
    cachedModule = native ?? null;
  } catch {
    cachedModule = null;
  }

  return cachedModule ?? null;
}
