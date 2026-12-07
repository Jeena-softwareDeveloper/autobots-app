import { ArrowUp, Check, Mic, Plus, X } from 'lucide-react-native';
import React, { useEffect, useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  Pressable,
  StyleSheet,
  Text,
  TextInput,
  View
} from 'react-native';
import {
  cancelRecording,
  startRecording,
  stopRecording,
  type RecordedAudioResult
} from '../../native/audioRecorder';
import { errorPulse, lightTap, successPulse } from '../../native/haptics';
import { useToastStore } from '../../store/toastStore';
import { useResponsiveScale } from '../../theme/responsive';
import { useAppTheme } from '../../theme/useAppTheme';
import { openDeviceSettings } from '../../utils/permissions';

export interface ChatComposerBarProps {
  onSendText: (text: string) => void;
  onVoiceAudioReady: (audio: RecordedAudioResult) => void;
  onPressPlus?: () => void;
  busy?: boolean;
  placeholder?: string;
}

function formatDurationClock(ms: number): string {
  const totalSec = Math.max(0, Math.floor(ms / 1000));
  const mins = Math.floor(totalSec / 60);
  const secs = totalSec % 60;
  return `${mins}:${secs.toString().padStart(2, '0')}`;
}

export function ChatComposerBar({
  onSendText,
  onVoiceAudioReady,
  onPressPlus,
  busy = false,
  placeholder = 'Ask Jeenu'
}: ChatComposerBarProps): React.JSX.Element {
  const showToast = useToastStore((s) => s.showToast);
  const { colors, isDark } = useAppTheme();
  const { rf } = useResponsiveScale();
  const [text, setText] = useState('');
  const [recording, setRecording] = useState(false);
  const [durationMs, setDurationMs] = useState(0);

  useEffect(() => {
    if (!recording) {
      return;
    }
    const startedAt = Date.now();
    const timer = setInterval(() => {
      setDurationMs(Date.now() - startedAt);
    }, 250);
    return () => {
      clearInterval(timer);
    };
  }, [recording]);

  useEffect(() => {
    return () => {
      void cancelRecording();
    };
  }, []);

  const handleSend = (): void => {
    const trimmed = text.trim();
    if (!trimmed || busy) {
      return;
    }
    lightTap();
    setText('');
    onSendText(trimmed);
  };

  const handleStartVoice = async (): Promise<void> => {
    if (busy || recording) {
      return;
    }
    lightTap();
    try {
      setDurationMs(0);
      await startRecording();
      setRecording(true);
    } catch (error) {
      errorPulse();
      const message = error instanceof Error ? error.message : 'Unable to start recording';
      if (message === 'MICROPHONE_PERMISSION_DENIED_PERMANENTLY') {
        Alert.alert(
          'Microphone Permission Needed',
          'Enable microphone access in Settings to speak bills or commands.',
          [
            { text: 'Cancel', style: 'cancel' },
            { text: 'Open Settings', onPress: () => void openDeviceSettings() }
          ]
        );
      } else {
        showToast({ type: 'error', message });
      }
    }
  };

  const handleStopVoice = async (): Promise<void> => {
    if (!recording) {
      return;
    }
    try {
      const result = await stopRecording();
      setRecording(false);
      setDurationMs(0);
      successPulse();
      onVoiceAudioReady(result);
    } catch (error) {
      setRecording(false);
      setDurationMs(0);
      errorPulse();
      const message = error instanceof Error ? error.message : 'Recording failed';
      showToast({ type: 'error', message });
    }
  };

  const handleCancelVoice = async (): Promise<void> => {
    lightTap();
    setRecording(false);
    setDurationMs(0);
    await cancelRecording();
  };

  const hasText = text.trim().length > 0;
  const canSend = hasText && !busy;

  return (
    <View style={{ backgroundColor: colors.canvas }} className="px-3.5 pb-0 pt-0.5">
      {recording ? (
        <View
          style={{
            borderRadius: 28,
            backgroundColor: isDark ? '#052E16' : '#ECFDF5',
            borderColor: '#16A34A'
          }}
          className="flex-row items-center justify-between border px-4 py-2"
        >
          <View className="flex-1 flex-row items-center gap-2.5">
            <View className="h-2.5 w-2.5 rounded-full bg-[#16A34A]" />
            <Text style={{ fontSize: rf(14), fontWeight: '600', color: colors.textPrimary }}>
              Listening...
            </Text>
            <Text
              style={{
                fontSize: rf(13.5),
                fontWeight: '700',
                fontVariant: ['tabular-nums'],
                color: isDark ? '#4ADE80' : '#16A34A'
              }}
            >
              {formatDurationClock(durationMs)}
            </Text>
          </View>

          <View className="flex-row items-center gap-2">
            <Pressable
              onPress={() => void handleCancelVoice()}
              style={{
                backgroundColor: colors.surface,
                borderColor: colors.border
              }}
              className="h-9 w-9 items-center justify-center rounded-full border"
              accessibilityRole="button"
              accessibilityLabel="Cancel voice recording"
            >
              <X size={16} strokeWidth={2.2} color={colors.textSecondary} />
            </Pressable>
            <Pressable
              onPress={() => void handleStopVoice()}
              className="h-9 flex-row items-center gap-1 rounded-full bg-[#16A34A] px-3.5"
              accessibilityRole="button"
              accessibilityLabel="Send voice recording"
            >
              <Check size={15} strokeWidth={2.4} color="#FFFFFF" />
              <Text style={{ fontSize: rf(13), fontWeight: '600' }} className="text-white">
                Done
              </Text>
            </Pressable>
          </View>
        </View>
      ) : (
        <View
          style={{
            borderRadius: 28,
            backgroundColor: colors.surface,
            borderColor: colors.border,
            shadowColor: '#0F172A',
            shadowOffset: { width: 0, height: 2 },
            shadowOpacity: isDark ? 0.2 : 0.05,
            shadowRadius: 8,
            elevation: 2
          }}
          className="min-h-[52px] flex-row items-center gap-1.5 border py-1.5 pl-2.5 pr-2"
        >
          <Pressable
            onPress={() => {
              lightTap();
              onPressPlus?.();
            }}
            disabled={busy}
            hitSlop={6}
            android_ripple={{ color: 'rgba(0, 0, 0, 0.06)', borderless: true }}
            style={({ pressed }) => (pressed ? { opacity: 0.65 } : undefined)}
            className="h-9 w-9 items-center justify-center rounded-full"
            accessibilityRole="button"
            accessibilityLabel="Open business docs and apps"
          >
            <Plus size={20} strokeWidth={2} color={colors.textSecondary} />
          </Pressable>

          <TextInput
            value={text}
            onChangeText={setText}
            placeholder={placeholder}
            placeholderTextColor={colors.textMuted}
            multiline
            maxLength={500}
            editable={!busy}
            style={{
              fontSize: rf(15),
              lineHeight: rf(21),
              maxHeight: 96,
              color: colors.textPrimary
            }}
            className="min-h-[38px] flex-1 py-2"
            returnKeyType="send"
            blurOnSubmit
            onSubmitEditing={handleSend}
          />

          <View className="flex-row items-center gap-1.5">
            <Pressable
              onPress={() => void handleStartVoice()}
              disabled={busy}
              hitSlop={6}
              android_ripple={{ color: 'rgba(37, 99, 235, 0.12)', borderless: true }}
              style={({ pressed }) => (pressed ? { opacity: 0.65 } : undefined)}
              className="h-9 w-9 items-center justify-center rounded-full"
              accessibilityRole="button"
              accessibilityLabel="Record voice command or bill"
            >
              <Mic size={19} strokeWidth={2} color={colors.textSecondary} />
            </Pressable>

            {hasText ? (
              <Pressable
                onPress={handleSend}
                disabled={!canSend}
                style={({ pressed }) => (pressed ? { opacity: 0.82 } : undefined)}
                className="h-9 w-9 items-center justify-center rounded-full bg-[#2563EB]"
                accessibilityRole="button"
                accessibilityLabel="Send message"
              >
                {busy ? (
                  <ActivityIndicator size="small" color="#FFFFFF" />
                ) : (
                  <ArrowUp size={18} strokeWidth={2.3} color="#FFFFFF" />
                )}
              </Pressable>
            ) : null}
          </View>
        </View>
      )}
    </View>
  );
}
