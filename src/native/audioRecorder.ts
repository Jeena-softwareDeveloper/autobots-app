import {
  AudioModule,
  RecordingPresets,
  setAudioModeAsync,
  type AudioRecorder
} from 'expo-audio';
import { requestMicrophonePermission } from '../utils/permissions';

export interface RecordedAudioResult {
  uri: string;
  durationMs: number;
  mimeType: string;
}

let activeRecorder: AudioRecorder | null = null;

async function resetAudioMode(): Promise<void> {
  await setAudioModeAsync({
    allowsRecording: false,
    playsInSilentMode: true
  }).catch(() => undefined);
}

export async function startRecording(): Promise<void> {
  const permission = await requestMicrophonePermission();
  if (!permission.granted) {
    throw new Error(
      permission.canAskAgain
        ? 'Microphone permission is required to record voice bills'
        : 'MICROPHONE_PERMISSION_DENIED_PERMANENTLY'
    );
  }

  if (activeRecorder) {
    await cancelRecording();
  }

  await setAudioModeAsync({
    allowsRecording: true,
    playsInSilentMode: true
  });

  const recorder = new AudioModule.AudioRecorder({
    ...RecordingPresets.HIGH_QUALITY,
    sampleRate: 16000,
    numberOfChannels: 1,
    bitRate: 64000,
    isMeteringEnabled: true
  });
  await recorder.prepareToRecordAsync();
  recorder.record();
  activeRecorder = recorder;
}

export function getRecordingMetering(): number | null {
  if (!activeRecorder) {
    return null;
  }
  try {
    const status = activeRecorder.getStatus();
    return typeof status.metering === 'number' ? status.metering : null;
  } catch {
    return null;
  }
}

export async function stopRecording(): Promise<RecordedAudioResult> {
  if (!activeRecorder) {
    throw new Error('No active voice recording');
  }

  const recorder = activeRecorder;
  activeRecorder = null;

  try {
    const status = recorder.getStatus();
    await recorder.stop();
    const uri = recorder.uri ?? status.url;
    await resetAudioMode();

    if (!uri) {
      throw new Error('Recorded audio URI unavailable');
    }

    return {
      uri,
      durationMs: status.durationMillis ?? 0,
      mimeType: 'audio/m4a'
    };
  } catch (error) {
    await resetAudioMode();
    throw error;
  }
}

export async function rotateRecordingChunk(): Promise<RecordedAudioResult | null> {
  if (!activeRecorder) {
    return null;
  }

  const previousRecorder = activeRecorder;
  activeRecorder = null;

  const status = previousRecorder.getStatus();
  await previousRecorder.stop();
  const uri = previousRecorder.uri ?? status.url;

  const nextRecorder = new AudioModule.AudioRecorder({
    ...RecordingPresets.HIGH_QUALITY,
    sampleRate: 16000,
    numberOfChannels: 1,
    bitRate: 64000,
    isMeteringEnabled: true
  });
  await nextRecorder.prepareToRecordAsync();
  nextRecorder.record();
  activeRecorder = nextRecorder;

  if (!uri) {
    return null;
  }

  return {
    uri,
    durationMs: status.durationMillis ?? 0,
    mimeType: 'audio/m4a'
  };
}

export async function cancelRecording(): Promise<void> {
  if (!activeRecorder) {
    return;
  }
  const recorder = activeRecorder;
  activeRecorder = null;
  await recorder.stop().catch(() => undefined);
  await resetAudioMode();
}
