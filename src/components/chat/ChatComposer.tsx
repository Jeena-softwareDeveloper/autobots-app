import {
  ArrowUp,
  LayoutGrid,
  Megaphone,
  Mic,
  Plus,
  Sparkles,
  Square
} from 'lucide-react-native';
import React, { useCallback, useEffect, useRef, useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  Keyboard,
  Platform,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View
} from 'react-native';
import Animated, {
  Easing,
  useAnimatedStyle,
  useSharedValue,
  withRepeat,
  withSequence,
  withTiming
} from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import {
  cancelRecording,
  startRecording,
  stopRecording,
  type RecordedAudioResult
} from '../../native/audioRecorder';
import { errorPulse, lightTap, successPulse } from '../../native/haptics';
import { getSpeechRecognitionModule } from '../../native/speechRecognizer';
import { useToastStore } from '../../store/toastStore';
import { useResponsiveScale } from '../../theme/responsive';
import { DESIGN_TOKENS } from '../../theme/tokens';
import { FONT_FAMILY } from '../../theme/typography';
import { useAppTheme } from '../../theme/useAppTheme';
import { openDeviceSettings } from '../../utils/permissions';

export interface ComposerQuickAction {
  key: string;
  label: string;
  variant?: 'primary' | 'default';
  iconKind?: 'spark' | 'skills' | 'ads' | 'dot';
  dotColor?: string;
  onPress: () => void;
}

export interface ChatComposerProps {
  onSendText: (text: string) => void;
  onVoiceAudioReady: (audio: RecordedAudioResult) => void;
  onPressAttach?: () => void;
  quickActions?: ComposerQuickAction[];
  triggerVoiceNonce?: number;
  busy?: boolean;
  placeholder?: string;
}

export function ChatComposer({
  onSendText,
  onVoiceAudioReady,
  onPressAttach,
  quickActions,
  triggerVoiceNonce = 0,
  busy = false,
  placeholder = 'Ask anything'
}: ChatComposerProps): React.JSX.Element {
  const insets = useSafeAreaInsets();
  const { colors, isDark } = useAppTheme();
  const { rf } = useResponsiveScale();
  const showToast = useToastStore((s) => s.showToast);

  const [text, setText] = useState('');
  const [interimText, setInterimText] = useState('');
  const [listening, setListening] = useState(false);
  const [recordingFallback, setRecordingFallback] = useState(false);
  const [keyboardVisible, setKeyboardVisible] = useState(false);

  const committedRef = useRef('');
  const interimRef = useRef('');
  const lastTriggerRef = useRef(0);

  const pulseScale = useSharedValue(1);

  useEffect(() => {
    const showEvent = Platform.OS === 'ios' ? 'keyboardWillShow' : 'keyboardDidShow';
    const hideEvent = Platform.OS === 'ios' ? 'keyboardWillHide' : 'keyboardDidHide';
    const showSub = Keyboard.addListener(showEvent, () => setKeyboardVisible(true));
    const hideSub = Keyboard.addListener(hideEvent, () => setKeyboardVisible(false));
    return () => {
      showSub.remove();
      hideSub.remove();
    };
  }, []);

  useEffect(() => {
    if (!listening) {
      pulseScale.value = 1;
      return;
    }
    pulseScale.value = withRepeat(
      withSequence(
        withTiming(1.08, { duration: 480, easing: Easing.inOut(Easing.ease) }),
        withTiming(1, { duration: 480, easing: Easing.inOut(Easing.ease) })
      ),
      -1,
      false
    );
  }, [listening, pulseScale]);

  const micPulseStyle = useAnimatedStyle(() => ({
    transform: [{ scale: pulseScale.value }]
  }));

  const appendRecognizedSegment = useCallback((segment: string) => {
    const cleaned = segment.trim();
    if (!cleaned) {
      return;
    }
    const base = committedRef.current.trim();
    const merged = base ? `${base} ${cleaned}` : cleaned;
    committedRef.current = merged;
    setText(merged);
  }, []);

  const flushInterim = useCallback(() => {
    const pending = interimRef.current.trim();
    if (!pending) {
      return;
    }
    interimRef.current = '';
    setInterimText('');
    appendRecognizedSegment(pending);
  }, [appendRecognizedSegment]);

  useEffect(() => {
    const speechMod = getSpeechRecognitionModule();
    if (!speechMod) {
      return;
    }

    const resultSub = speechMod.addListener('result', (event) => {
      const transcript = event.results[0]?.transcript?.trim() ?? '';
      if (!transcript) {
        return;
      }
      if (event.isFinal) {
        interimRef.current = '';
        setInterimText('');
        appendRecognizedSegment(transcript);
      } else {
        interimRef.current = transcript;
        setInterimText(transcript);
      }
    });

    const errorSub = speechMod.addListener('error', (event) => {
      flushInterim();
      setListening(false);
      if (event.error === 'not-allowed' || event.error === 'service-not-allowed') {
        showToast({
          type: 'error',
          message: 'Microphone permission denied. Enable Microphone in Settings.'
        });
      }
    });

    const endSub = speechMod.addListener('end', () => {
      flushInterim();
      setListening(false);
    });

    return () => {
      resultSub.remove();
      errorSub.remove();
      endSub.remove();
    };
  }, [appendRecognizedSegment, flushInterim, showToast]);

  useEffect(() => {
    return () => {
      const speechMod = getSpeechRecognitionModule();
      speechMod?.abort();
      void cancelRecording();
    };
  }, []);

  const stopLiveVoice = useCallback(() => {
    const speechMod = getSpeechRecognitionModule();
    speechMod?.stop();
    flushInterim();
    setListening(false);
  }, [flushInterim]);

  const handleToggleMic = useCallback(async (): Promise<void> => {
    if (busy) {
      return;
    }
    lightTap();

    if (listening) {
      if (recordingFallback) {
        try {
          const result = await stopRecording();
          setRecordingFallback(false);
          setListening(false);
          successPulse();
          onVoiceAudioReady(result);
        } catch (error) {
          setRecordingFallback(false);
          setListening(false);
          errorPulse();
          showToast({
            type: 'error',
            message: error instanceof Error ? error.message : 'Unable to stop recording'
          });
        }
        return;
      }

      stopLiveVoice();
      return;
    }

    try {
      const speechMod = getSpeechRecognitionModule();
      if (speechMod) {
        const perm = await speechMod.requestPermissionsAsync();
        if (!perm.granted) {
          if (!perm.canAskAgain) {
            Alert.alert(
              'Microphone Permission Needed',
              'Enable microphone access in Settings to speak bills or commands.',
              [
                { text: 'Cancel', style: 'cancel' },
                { text: 'Open Settings', onPress: () => void openDeviceSettings() }
              ]
            );
          } else {
            showToast({
              type: 'error',
              message: 'Microphone permission is required for voice commands'
            });
          }
          return;
        }

        committedRef.current = text.trim();
        interimRef.current = '';
        setInterimText('');
        setRecordingFallback(false);
        setListening(true);

        speechMod.start({
          lang: 'en-IN',
          interimResults: true,
          continuous: true,
          addsPunctuation: true
        });
        return;
      }

      await startRecording();
      setRecordingFallback(true);
      setListening(true);
    } catch (error) {
      setListening(false);
      setRecordingFallback(false);
      errorPulse();
      const message = error instanceof Error ? error.message : 'Unable to start voice input';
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
  }, [busy, listening, onVoiceAudioReady, recordingFallback, showToast, stopLiveVoice, text]);

  useEffect(() => {
    if (triggerVoiceNonce > 0 && triggerVoiceNonce !== lastTriggerRef.current) {
      lastTriggerRef.current = triggerVoiceNonce;
      if (!listening && !busy) {
        void handleToggleMic();
      }
    }
  }, [busy, handleToggleMic, listening, triggerVoiceNonce]);

  const displayedText =
    listening && !recordingFallback && interimText
      ? `${committedRef.current.trim()} ${interimText}`.trim()
      : text;

  const trimmedText = displayedText.trim();
  const hasText = trimmedText.length > 0;

  const handleSend = (): void => {
    if (!hasText || busy) {
      return;
    }
    if (listening && !recordingFallback) {
      stopLiveVoice();
    }
    lightTap();
    committedRef.current = '';
    interimRef.current = '';
    setInterimText('');
    setText('');
    onSendText(trimmedText);
  };

  const secondaryPillBg = isDark ? '#27272A' : DESIGN_TOKENS.canvas;
  const sendBg = isDark ? '#FFFFFF' : DESIGN_TOKENS.primary;
  const sendFg = isDark ? '#0F172A' : '#FFFFFF';

  return (
    <View
      style={[
        styles.outerWrap,
        {
          backgroundColor: colors.canvas,
          paddingBottom: keyboardVisible ? 8 : Math.max(insets.bottom, 12)
        }
      ]}
    >
      {listening ? (
        <View
          style={[
            styles.listeningBanner,
            {
              backgroundColor: isDark ? '#052E16' : DESIGN_TOKENS.statusActiveBg,
              borderColor: isDark ? '#166534' : '#BBF7D0'
            }
          ]}
        >
          <View style={styles.listeningDot} />
          <Text
            style={[
              styles.listeningLabel,
              {
                fontSize: rf(12),
                color: isDark ? '#4ADE80' : DESIGN_TOKENS.statusActiveText
              }
            ]}
          >
            {recordingFallback
              ? 'Recording audio — tap stop when done'
              : 'Listening — speak naturally in English or Tamil'}
          </Text>
        </View>
      ) : null}

      {quickActions && quickActions.length > 0 && !listening ? (
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          overScrollMode="never"
          keyboardShouldPersistTaps="handled"
          contentContainerStyle={styles.quickChipsRow}
        >
          {quickActions.map((chip) => {
            const isPrimary = chip.variant === 'primary';
            return (
              <TouchableOpacity
                key={chip.key}
                activeOpacity={0.8}
                disabled={busy}
                onPress={() => {
                  lightTap();
                  chip.onPress();
                }}
                style={[
                  styles.quickChip,
                  {
                    backgroundColor: isPrimary
                      ? isDark
                        ? '#172554'
                        : DESIGN_TOKENS.softIndigo
                      : colors.surface,
                    borderColor: isPrimary
                      ? isDark
                        ? '#1D4ED8'
                        : '#BFDBFE'
                      : colors.border,
                    opacity: busy ? 0.55 : 1
                  }
                ]}
                accessibilityRole="button"
                accessibilityLabel={chip.label}
              >
                {chip.iconKind === 'spark' ? (
                  <Sparkles
                    size={15}
                    strokeWidth={2}
                    color={isPrimary ? '#60A5FA' : DESIGN_TOKENS.primary}
                  />
                ) : chip.iconKind === 'skills' ? (
                  <LayoutGrid
                    size={14}
                    strokeWidth={2}
                    color={colors.textPrimary}
                  />
                ) : chip.iconKind === 'ads' ? (
                  <Megaphone
                    size={14}
                    strokeWidth={2}
                    color={colors.textPrimary}
                  />
                ) : chip.dotColor ? (
                  <View
                    style={[styles.chipDot, { backgroundColor: chip.dotColor }]}
                  />
                ) : null}
                <Text
                  numberOfLines={1}
                  style={[
                    styles.quickChipText,
                    {
                      fontSize: rf(13),
                      color: isPrimary
                        ? isDark
                          ? '#93C5FD'
                          : DESIGN_TOKENS.primary
                        : colors.textPrimary
                    }
                  ]}
                >
                  {chip.label}
                </Text>
              </TouchableOpacity>
            );
          })}
        </ScrollView>
      ) : null}

      <View
        style={[
          styles.composerBox,
          {
            backgroundColor: colors.surface,
            borderColor: listening ? DESIGN_TOKENS.statusActiveDot : colors.border
          }
        ]}
      >
        <TextInput
          value={displayedText}
          onChangeText={(next) => {
            committedRef.current = next;
            interimRef.current = '';
            setInterimText('');
            setText(next);
          }}
          placeholder={placeholder}
          placeholderTextColor={colors.textMuted}
          multiline
          maxLength={800}
          editable={!busy}
          style={[
            styles.input,
            {
              fontSize: rf(15.5),
              lineHeight: rf(21),
              color: colors.textPrimary
            }
          ]}
          returnKeyType="send"
          blurOnSubmit
          onSubmitEditing={handleSend}
        />

        <View style={styles.controlsRow}>
          <View style={styles.controlsLeft}>
            <TouchableOpacity
              activeOpacity={0.78}
              onPress={() => {
                lightTap();
                onPressAttach?.();
              }}
              disabled={busy}
              style={[
                styles.circleActionBtn,
                { backgroundColor: secondaryPillBg }
              ]}
              accessibilityRole="button"
              accessibilityLabel="Attach price list or create GST invoice"
            >
              <Plus size={18} strokeWidth={2.2} color={colors.textPrimary} />
            </TouchableOpacity>
          </View>

          <View style={styles.controlsRight}>
            <Animated.View style={micPulseStyle}>
              <TouchableOpacity
                activeOpacity={0.8}
                onPress={() => void handleToggleMic()}
                disabled={busy}
                style={[
                  styles.circleActionBtn,
                  {
                    backgroundColor: listening ? '#DC2626' : secondaryPillBg
                  }
                ]}
                accessibilityRole="button"
                accessibilityLabel={listening ? 'Stop voice input' : 'Start voice input'}
              >
                {listening ? (
                  <Square
                    size={13}
                    strokeWidth={2.2}
                    color="#FFFFFF"
                    fill="#FFFFFF"
                  />
                ) : (
                  <Mic size={17} strokeWidth={2.1} color={colors.textPrimary} />
                )}
              </TouchableOpacity>
            </Animated.View>

            {hasText && !recordingFallback ? (
              <TouchableOpacity
                activeOpacity={0.82}
                onPress={handleSend}
                disabled={busy}
                style={[styles.circleActionBtn, { backgroundColor: sendBg }]}
                accessibilityRole="button"
                accessibilityLabel="Send message"
              >
                {busy ? (
                  <ActivityIndicator size="small" color={sendFg} />
                ) : (
                  <ArrowUp size={18} strokeWidth={2.4} color={sendFg} />
                )}
              </TouchableOpacity>
            ) : null}
          </View>
        </View>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  outerWrap: {
    paddingTop: 6,
    gap: 10
  },
  listeningBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    alignSelf: 'flex-start',
    gap: 7,
    borderRadius: 999,
    borderWidth: 1,
    marginHorizontal: 14,
    paddingHorizontal: 10,
    paddingVertical: 4
  },
  listeningDot: {
    width: 7,
    height: 7,
    borderRadius: 3.5,
    backgroundColor: '#16A34A'
  },
  listeningLabel: {
    fontFamily: FONT_FAMILY.semibold
  },
  quickChipsRow: {
    paddingHorizontal: 14,
    gap: 8,
    alignItems: 'center'
  },
  quickChip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 7,
    minHeight: 38,
    borderRadius: 999,
    borderWidth: 1,
    paddingHorizontal: 14,
    paddingVertical: 8
  },
  chipDot: {
    width: 7,
    height: 7,
    borderRadius: 3.5
  },
  quickChipText: {
    fontFamily: FONT_FAMILY.semibold
  },
  composerBox: {
    marginHorizontal: 12,
    borderRadius: 24,
    borderWidth: 1,
    paddingHorizontal: 14,
    paddingTop: 10,
    paddingBottom: 10,
    gap: 10
  },
  input: {
    minHeight: 28,
    maxHeight: 110,
    paddingHorizontal: 4,
    paddingVertical: 2,
    fontFamily: FONT_FAMILY.regular
  },
  controlsRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 8
  },
  controlsLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8
  },
  controlsRight: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8
  },
  circleActionBtn: {
    width: 36,
    height: 36,
    borderRadius: 18,
    alignItems: 'center',
    justifyContent: 'center'
  }
});
