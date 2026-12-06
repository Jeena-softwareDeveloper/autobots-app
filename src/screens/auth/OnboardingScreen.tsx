import { useMutation, useQueryClient } from '@tanstack/react-query';
import {
  ArrowLeft,
  ArrowRight,
  Building2,
  Check,
  IndianRupee,
  Mic,
  MicOff,
  Sparkles
} from 'lucide-react-native';
import React, { useCallback, useEffect, useRef, useState, type ComponentRef } from 'react';
import {
  ActivityIndicator,
  Animated,
  Easing,
  Keyboard,
  KeyboardAvoidingView,
  Platform,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import {
  cancelRecording,
  getRecordingMetering,
  startRecording,
  stopRecording
} from '../../native/audioRecorder';
import { errorPulse, lightTap, successPulse } from '../../native/haptics';
import { getSpeechRecognitionModule } from '../../native/speechRecognizer';
import { tenantService } from '../../services/tenantService';
import { useAuthStore } from '../../store/authStore';
import { useTenantStore } from '../../store/tenantStore';
import { useToastStore } from '../../store/toastStore';
import { useAppTheme } from '../../theme/useAppTheme';
import type { PreferredLanguage } from '../../types/auth.types';
import { upiConfigSchema } from '../../validations/recovery.validation';

const INDUSTRIES = [
  'Wholesale & Trading',
  'Retail & Kirana',
  'Manufacturing',
  'Textiles & Apparel',
  'Services & Agency',
  'Medical & Clinic'
] as const;

type SpeechMode = 'auto' | 'en' | 'ta' | 'hi';

const SPEECH_MODES: Array<{
  mode: SpeechMode;
  pillLabel: string;
  speechLocale: string;
  whisperLang?: 'en' | 'ta' | 'hi';
}> = [
  { mode: 'auto', pillLabel: 'Auto (EN / தமிழ்)', speechLocale: 'en-IN' },
  { mode: 'en', pillLabel: 'English', speechLocale: 'en-IN', whisperLang: 'en' },
  { mode: 'ta', pillLabel: 'தமிழ்', speechLocale: 'ta-IN', whisperLang: 'ta' },
  { mode: 'hi', pillLabel: 'हिन्दी', speechLocale: 'hi-IN', whisperLang: 'hi' }
];

const LANGUAGES: Array<{
  code: PreferredLanguage;
  speechLocale: string;
  shortLabel: string;
  label: string;
  sublabel: string;
}> = [
  {
    code: 'en',
    speechLocale: 'en-IN',
    shortLabel: 'EN / Tanglish',
    label: 'English',
    sublabel: 'Indian Business English'
  },
  {
    code: 'ta',
    speechLocale: 'ta-IN',
    shortLabel: 'தமிழ்',
    label: 'Tamil (தமிழ்)',
    sublabel: 'Tamil & Tanglish'
  },
  {
    code: 'hi',
    speechLocale: 'hi-IN',
    shortLabel: 'हिन्दी',
    label: 'Hindi (हिन्दी)',
    sublabel: 'Hindi & Hinglish'
  }
];

const WAVE_BAR_CONFIGS = [
  { id: 'w1', minScale: 0.25, maxScale: 0.72, delayMs: 0 },
  { id: 'w2', minScale: 0.35, maxScale: 0.92, delayMs: 90 },
  { id: 'w3', minScale: 0.3, maxScale: 1.0, delayMs: 180 },
  { id: 'w4', minScale: 0.4, maxScale: 0.85, delayMs: 60 },
  { id: 'w5', minScale: 0.28, maxScale: 0.98, delayMs: 140 },
  { id: 'w6', minScale: 0.42, maxScale: 1.0, delayMs: 210 },
  { id: 'w7', minScale: 0.32, maxScale: 0.88, delayMs: 40 },
  { id: 'w8', minScale: 0.26, maxScale: 0.95, delayMs: 160 },
  { id: 'w9', minScale: 0.36, maxScale: 0.78, delayMs: 110 },
  { id: 'w10', minScale: 0.24, maxScale: 0.9, delayMs: 190 },
  { id: 'w11', minScale: 0.28, maxScale: 0.68, delayMs: 70 }
] as const;

function VoiceWaveBar({
  active,
  minScale,
  maxScale,
  delayMs,
  volumeAnim,
  barColor
}: {
  active: boolean;
  minScale: number;
  maxScale: number;
  delayMs: number;
  volumeAnim: Animated.Value;
  barColor: string;
}): React.JSX.Element {
  const waveAnim = useRef(new Animated.Value(minScale)).current;

  useEffect(() => {
    if (!active) {
      waveAnim.setValue(minScale);
      return;
    }

    const loop = Animated.loop(
      Animated.sequence([
        Animated.delay(delayMs),
        Animated.timing(waveAnim, {
          toValue: maxScale,
          duration: 280,
          easing: Easing.inOut(Easing.ease),
          useNativeDriver: true
        }),
        Animated.timing(waveAnim, {
          toValue: minScale,
          duration: 280,
          easing: Easing.inOut(Easing.ease),
          useNativeDriver: true
        })
      ])
    );

    loop.start();
    return () => {
      loop.stop();
    };
  }, [active, delayMs, maxScale, minScale, waveAnim]);

  const combinedScale = Animated.multiply(waveAnim, volumeAnim);

  return (
    <Animated.View
      style={[
        styles.waveBar,
        {
          backgroundColor: barColor,
          transform: [{ scaleY: combinedScale }]
        }
      ]}
    />
  );
}

export interface OnboardingScreenProps {
  onSkip?: () => void;
}

export function OnboardingScreen({ onSkip }: OnboardingScreenProps): React.JSX.Element {
  const insets = useSafeAreaInsets();
  const queryClient = useQueryClient();
  const { isDark, colors } = useAppTheme();
  const profile = useAuthStore((s) => s.profile);
  const updateProfile = useAuthStore((s) => s.updateProfile);
  const tenants = useTenantStore((s) => s.tenants);
  const activeTenant = useTenantStore((s) => s.activeTenant);
  const setTenants = useTenantStore((s) => s.setTenants);
  const showToast = useToastStore((s) => s.showToast);

  const [step, setStep] = useState<1 | 2 | 3>(1);

  const defaultName =
    activeTenant && !activeTenant.businessName.endsWith("'s Business")
      ? activeTenant.businessName
      : '';
  const [businessName, setBusinessName] = useState(defaultName);
  const [industry, setIndustry] = useState<string>(
    activeTenant && activeTenant.businessCategory !== 'General'
      ? activeTenant.businessCategory
      : INDUSTRIES[0]
  );
  const [businessDetails, setBusinessDetails] = useState(
    activeTenant?.businessDetails ?? ''
  );
  const [preferredLanguage, setPreferredLanguage] = useState<PreferredLanguage>(
    profile?.preferredLanguage ?? 'en'
  );
  const [speechMode, setSpeechMode] = useState<SpeechMode>('auto');
  const [businessAddress, setBusinessAddress] = useState(
    activeTenant?.businessAddress ?? ''
  );
  const [gstin, setGstin] = useState(activeTenant?.gstin ?? '');
  const [upiId, setUpiId] = useState(activeTenant?.upiId ?? '');
  const [stepError, setStepError] = useState<string | null>(null);

  const [listening, setListening] = useState(false);
  const [recordingFallback, setRecordingFallback] = useState(false);
  const [transcribing, setTranscribing] = useState(false);
  const [interimText, setInterimText] = useState('');

  const businessNameInputRef = useRef<ComponentRef<typeof TextInput> | null>(null);
  const detailsInputRef = useRef<ComponentRef<typeof TextInput> | null>(null);
  const committedDetailsRef = useRef(businessDetails);
  const interimTextRef = useRef('');
  const pulseAnim = useRef(new Animated.Value(1)).current;
  const volumeAnim = useRef(new Animated.Value(0.85)).current;

  const commitTranscriptSegment = useCallback((segment: string): void => {
    const cleaned = segment.trim();
    if (!cleaned) {
      return;
    }
    const base = committedDetailsRef.current.trim();
    const merged = base ? `${base} ${cleaned}` : cleaned;
    committedDetailsRef.current = merged;
    setBusinessDetails(merged);
  }, []);

  const flushPendingInterim = useCallback((): void => {
    if (interimTextRef.current) {
      commitTranscriptSegment(interimTextRef.current);
      interimTextRef.current = '';
      setInterimText('');
    }
  }, [commitTranscriptSegment]);

  const dismissKeyboardNow = useCallback((): void => {
    businessNameInputRef.current?.blur();
    detailsInputRef.current?.blur();
    Keyboard.dismiss();
  }, []);

  useEffect(() => {
    if (!listening) {
      committedDetailsRef.current = businessDetails;
    }
  }, [businessDetails, listening]);

  useEffect(() => {
    if (!listening) {
      pulseAnim.setValue(1);
      volumeAnim.setValue(0.85);
      return;
    }
    const loop = Animated.loop(
      Animated.sequence([
        Animated.timing(pulseAnim, {
          toValue: 1.18,
          duration: 550,
          easing: Easing.inOut(Easing.ease),
          useNativeDriver: true
        }),
        Animated.timing(pulseAnim, {
          toValue: 1,
          duration: 550,
          easing: Easing.inOut(Easing.ease),
          useNativeDriver: true
        })
      ])
    );
    loop.start();
    return () => loop.stop();
  }, [listening, pulseAnim, volumeAnim]);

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
        commitTranscriptSegment(transcript);
        interimTextRef.current = '';
        setInterimText('');
      } else {
        interimTextRef.current = transcript;
        setInterimText(transcript);
      }
    });

    const volumeSub = speechMod.addListener('volumechange', (event) => {
      const normalized = Math.max(0.65, Math.min(1.35, 0.7 + (event.value + 2) / 16));
      Animated.timing(volumeAnim, {
        toValue: normalized,
        duration: 90,
        useNativeDriver: true
      }).start();
    });

    const errorSub = speechMod.addListener('error', (event) => {
      flushPendingInterim();
      setListening(false);
      if (event.error === 'not-allowed' || event.error === 'service-not-allowed') {
        showToast({
          type: 'error',
          message: 'Speech service permission denied. Please enable Google Speech/Mic permission.'
        });
      } else if (event.error === 'network') {
        showToast({
          type: 'error',
          message: 'Network error during speech recognition — please check internet or type.'
        });
      } else if (event.error !== 'aborted' && event.error !== 'no-speech') {
        showToast({
          type: 'info',
          message: 'Voice input paused — spoken text is saved in the box.'
        });
      }
    });

    const endSub = speechMod.addListener('end', () => {
      flushPendingInterim();
      setListening(false);
    });

    return () => {
      resultSub.remove();
      volumeSub.remove();
      errorSub.remove();
      endSub.remove();
      try {
        speechMod.stop();
      } catch {
        // Ignore cleanup if recognizer is already stopped
      }
    };
  }, [commitTranscriptSegment, flushPendingInterim, showToast, volumeAnim]);

  useEffect(() => {
    return () => {
      void cancelRecording().catch(() => undefined);
    };
  }, []);

  useEffect(() => {
    if (!listening || !recordingFallback) {
      return;
    }

    const timer = setInterval(() => {
      const db = getRecordingMetering();
      if (db === null) {
        return;
      }
      const clamped = Math.max(-55, Math.min(0, db));
      const normalized = 0.65 + ((clamped + 55) / 55) * 0.75;
      Animated.timing(volumeAnim, {
        toValue: normalized,
        duration: 85,
        useNativeDriver: true
      }).start();
    }, 95);

    return () => clearInterval(timer);
  }, [listening, recordingFallback, volumeAnim]);

  const toggleVoiceInput = async (): Promise<void> => {
    lightTap();
    dismissKeyboardNow();

    if (transcribing) {
      return;
    }

    const speechMod = getSpeechRecognitionModule();

    if (listening && recordingFallback) {
      setListening(false);
      setRecordingFallback(false);
      setTranscribing(true);
      try {
        const audio = await stopRecording();
        const selectedMode =
          SPEECH_MODES.find((item) => item.mode === speechMode) ?? SPEECH_MODES[0]!;
        const { transcript } = await tenantService.transcribeOnboardingAudio(
          audio.uri,
          audio.mimeType,
          selectedMode.whisperLang
        );
        if (transcript.trim()) {
          commitTranscriptSegment(transcript);
          successPulse();
        }
      } catch (error) {
        errorPulse();
        showToast({
          type: 'error',
          message:
            error instanceof Error
              ? error.message
              : 'Unable to transcribe audio — please type your business details.'
        });
      } finally {
        setTranscribing(false);
      }
      return;
    }

    if (listening) {
      try {
        speechMod?.stop();
      } catch {
        flushPendingInterim();
        setListening(false);
      }
      return;
    }

    try {
      const available =
        speechMod && typeof speechMod.isRecognitionAvailable === 'function'
          ? speechMod.isRecognitionAvailable()
          : false;

      if (speechMod && available) {
        const permission = await speechMod.requestPermissionsAsync();
        if (!permission.granted) {
          errorPulse();
          showToast({
            type: 'error',
            message: 'Microphone permission is required to dictate your business details.'
          });
          return;
        }

        committedDetailsRef.current = businessDetails;
        interimTextRef.current = '';
        setInterimText('');
        setRecordingFallback(false);
        setListening(true);

        const selectedLocale =
          SPEECH_MODES.find((item) => item.mode === speechMode)?.speechLocale ?? 'en-IN';

        speechMod.start({
          lang: selectedLocale,
          interimResults: true,
          continuous: true,
          addsPunctuation: true,
          volumeChangeEventOptions: {
            enabled: true,
            intervalMillis: 100
          }
        });
        return;
      }

      committedDetailsRef.current = businessDetails;
      interimTextRef.current = '';
      await startRecording();
      setRecordingFallback(true);
      setListening(true);
    } catch (error) {
      setListening(false);
      setRecordingFallback(false);
      showToast({
        type: 'info',
        message:
          error instanceof Error
            ? error.message
            : 'Voice input unavailable on this device — please type your business details.'
      });
    }
  };

  const polishMutation = useMutation({
    mutationFn: () =>
      tenantService.polishBusinessDetails({
        businessName: businessName.trim() || undefined,
        industry,
        rawText: businessDetails.trim(),
        preferredLanguage
      }),
    onSuccess: (res) => {
      committedDetailsRef.current = res.polishedText;
      interimTextRef.current = '';
      setInterimText('');
      setBusinessDetails(res.polishedText);
      successPulse();
      showToast({
        type: 'success',
        message: 'Refined with DeepSeek AI'
      });
    },
    onError: (error: Error) => {
      errorPulse();
      showToast({ type: 'error', message: error.message });
    }
  });

  const onboardingMutation = useMutation({
    mutationFn: () =>
      tenantService.completeOnboarding({
        businessName: businessName.trim(),
        industry,
        businessDetails: businessDetails.trim() || undefined,
        preferredLanguage,
        currencyCode: 'INR',
        ...(gstin.trim() ? { gstin: gstin.trim().toUpperCase() } : {}),
        ...(businessAddress.trim() ? { businessAddress: businessAddress.trim() } : {}),
        ...(upiId.trim() ? { upiId: upiId.trim() } : {})
      }),
    onSuccess: async (res) => {
      successPulse();
      updateProfile(res.user);

      const updatedSummary = {
        id: res.tenant.id,
        businessName: res.tenant.businessName,
        gstin: res.tenant.gstin,
        businessAddress: res.tenant.businessAddress,
        businessCategory: res.tenant.businessCategory,
        businessDetails: res.tenant.businessDetails,
        upiId: res.tenant.upiId,
        upiPayeeName: res.tenant.upiPayeeName,
        planStatus: res.tenant.planStatus,
        role: 'OWNER' as const,
        createdAt: res.tenant.createdAt,
        updatedAt: res.tenant.updatedAt,
        owner: {
          id: res.user.id,
          fullName: res.user.fullName
        }
      };

      const existingIdx = tenants.findIndex((t) => t.id === updatedSummary.id);
      const nextTenants =
        existingIdx >= 0
          ? tenants.map((t, i) => (i === existingIdx ? updatedSummary : t))
          : [...tenants, updatedSummary];

      setTenants(nextTenants, updatedSummary.id);

      await Promise.all([
        queryClient.invalidateQueries({ queryKey: ['dashboard-summary'] }),
        queryClient.invalidateQueries({ queryKey: ['upi-config'] }),
        queryClient.invalidateQueries({ queryKey: ['oauth-connections'] })
      ]);

      showToast({
        type: 'success',
        message: `Jeenu configured ${res.skills.length} AI skills for ${res.tenant.businessName}`
      });
    },
    onError: (error: Error) => {
      errorPulse();
      showToast({ type: 'error', message: error.message });
    }
  });

  const handleNext = (): void => {
    lightTap();
    dismissKeyboardNow();
    if (step === 1) {
      if (businessName.trim().length < 2) {
        setStepError('Enter your business name (at least 2 characters)');
        return;
      }
      if (listening) {
        if (recordingFallback) {
          setRecordingFallback(false);
          void cancelRecording().catch(() => undefined);
        } else {
          flushPendingInterim();
          try {
            getSpeechRecognitionModule()?.stop();
          } catch {
            // Ignore stop error if already stopped
          }
        }
        setListening(false);
      }
      setStepError(null);
      setStep(2);
      return;
    }

    if (step === 2) {
      setStepError(null);
      setStep(3);
      return;
    }

    if (upiId.trim()) {
      const parsedUpi = upiConfigSchema.safeParse({ upiId: upiId.trim() });
      if (!parsedUpi.success) {
        setStepError(parsedUpi.error.issues[0]?.message ?? 'Invalid UPI ID');
        return;
      }
    }

    setStepError(null);
    onboardingMutation.mutate();
  };

  const displayedDetailsValue =
    listening && interimText
      ? `${committedDetailsRef.current.trim()} ${interimText}`.trim()
      : businessDetails;

  const activeSpeechMode =
    SPEECH_MODES.find((item) => item.mode === speechMode) ?? SPEECH_MODES[0]!;

  const bg = isDark ? colors.canvas : '#FFFFFF';
  const surface = isDark ? colors.surface : '#F8FAFC';
  const cardBg = isDark ? colors.elevated : '#FFFFFF';
  const titleColor = isDark ? colors.textPrimary : '#0F172A';
  const secondaryColor = isDark ? colors.textSecondary : '#64748B';
  const borderColor = isDark ? colors.border : '#CBD5E1';

  return (
    <View style={[styles.screen, { backgroundColor: bg, paddingTop: insets.top + 8 }]}>
      <View style={styles.headerRow}>
        {step > 1 ? (
          <TouchableOpacity
            onPress={() => {
              lightTap();
              setStepError(null);
              setStep((prev) => (prev === 3 ? 2 : 1));
            }}
            style={[styles.backBtn, { backgroundColor: cardBg, borderColor }]}
            accessibilityRole="button"
          >
            <ArrowLeft size={18} strokeWidth={2} color={titleColor} />
          </TouchableOpacity>
        ) : (
          <View style={styles.headerBrand}>
            <Building2 size={18} strokeWidth={2} color="#0052CC" />
            <Text style={[styles.headerBrandText, { color: titleColor }]}>
              Workspace Setup
            </Text>
          </View>
        )}

        <View style={styles.headerRight}>
          <View style={styles.stepPill}>
            <View style={styles.stepDot} />
            <Text style={styles.stepPillText}>Step {step} of 3</Text>
          </View>
          {onSkip && step === 1 ? (
            <TouchableOpacity
              onPress={() => {
                lightTap();
                onSkip();
              }}
              hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
              accessibilityRole="button"
            >
              <Text style={[styles.skipText, { color: secondaryColor }]}>Skip</Text>
            </TouchableOpacity>
          ) : null}
        </View>
      </View>

      <KeyboardAvoidingView
        style={styles.flexOne}
        behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
      >
        <ScrollView
          style={styles.flexOne}
          contentContainerStyle={styles.scrollContent}
          keyboardShouldPersistTaps="handled"
          showsVerticalScrollIndicator={false}
        >
          {step === 1 ? (
            <View style={styles.section}>
              <Text style={[styles.title, { color: titleColor }]}>
                Tell Jeenu about your business
              </Text>
              <Text style={[styles.subtitle, { color: secondaryColor }]}>
                Type or tap the mic to speak in English, Tamil, Tanglish, or Hindi — Jeenu
                auto-configures your billing &amp; recovery skills.
              </Text>

              <View style={styles.fieldGroup}>
                <Text style={[styles.label, { color: titleColor }]}>Business Name *</Text>
                <TextInput
                  ref={businessNameInputRef}
                  value={businessName}
                  onChangeText={(text) => {
                    setBusinessName(text);
                    if (stepError) setStepError(null);
                  }}
                  placeholder="e.g. Sri Murugan Hardware"
                  placeholderTextColor={isDark ? colors.textMuted : '#94A3B8'}
                  style={[
                    styles.singleInput,
                    { backgroundColor: surface, borderColor, color: titleColor }
                  ]}
                />
              </View>

              <View style={styles.fieldGroup}>
                <Text style={[styles.label, { color: titleColor }]}>Industry</Text>
                <View style={styles.chipWrap}>
                  {INDUSTRIES.map((item) => {
                    const selected = industry === item;
                    return (
                      <TouchableOpacity
                        key={item}
                        onPress={() => {
                          lightTap();
                          setIndustry(item);
                        }}
                        style={[
                          styles.industryChip,
                          selected
                            ? styles.industryChipActive
                            : { backgroundColor: surface, borderColor }
                        ]}
                        accessibilityRole="button"
                      >
                        <Text
                          style={[
                            styles.industryChipText,
                            { color: selected ? '#FFFFFF' : secondaryColor }
                          ]}
                        >
                          {item}
                        </Text>
                      </TouchableOpacity>
                    );
                  })}
                </View>
              </View>

              <View style={styles.fieldGroup}>
                <View style={styles.detailsHeaderRow}>
                  <Text style={[styles.label, { color: titleColor }]}>
                    About Your Business
                  </Text>
                  <TouchableOpacity
                    activeOpacity={0.84}
                    onPress={() => void toggleVoiceInput()}
                    style={[
                      styles.micBtn,
                      listening ? styles.micBtnListening : styles.micBtnIdle
                    ]}
                    accessibilityRole="button"
                    accessibilityLabel={
                      listening ? 'Stop voice dictation' : 'Speak business details'
                    }
                  >
                    <Animated.View style={{ transform: [{ scale: pulseAnim }] }}>
                      {listening ? (
                        <MicOff size={15} strokeWidth={2.2} color="#FFFFFF" />
                      ) : (
                        <Mic size={15} strokeWidth={2.2} color="#0052CC" />
                      )}
                    </Animated.View>
                    <Text
                      style={[
                        styles.micBtnText,
                        { color: listening ? '#FFFFFF' : '#0052CC' }
                      ]}
                    >
                      {transcribing
                        ? 'Transcribing...'
                        : listening
                          ? 'Stop Listening'
                          : 'Tap to Speak'}
                    </Text>
                  </TouchableOpacity>
                </View>

                <View style={styles.speechLangRow}>
                  {SPEECH_MODES.map((item) => {
                    const selected = speechMode === item.mode;
                    return (
                      <TouchableOpacity
                        key={item.mode}
                        disabled={listening || transcribing}
                        onPress={() => {
                          lightTap();
                          setSpeechMode(item.mode);
                          if (item.mode === 'en' || item.mode === 'ta' || item.mode === 'hi') {
                            setPreferredLanguage(item.mode);
                          }
                        }}
                        style={[
                          styles.speechLangPill,
                          {
                            backgroundColor: selected
                              ? isDark
                                ? '#1E3A8A'
                                : '#EFF6FF'
                              : surface,
                            borderColor: selected ? '#0052CC' : borderColor
                          }
                        ]}
                        accessibilityRole="button"
                      >
                        <Text
                          style={[
                            styles.speechLangText,
                            { color: selected ? '#0052CC' : secondaryColor }
                          ]}
                        >
                          {item.pillLabel}
                        </Text>
                      </TouchableOpacity>
                    );
                  })}
                </View>

                <View
                  style={[
                    styles.textAreaWrap,
                    {
                      backgroundColor: surface,
                      borderColor: listening ? '#DC2626' : borderColor,
                      borderWidth: listening ? 1.6 : 1.2
                    }
                  ]}
                >
                  <TextInput
                    ref={detailsInputRef}
                    value={displayedDetailsValue}
                    editable={!listening && !transcribing && !polishMutation.isPending}
                    onChangeText={(text) => {
                      committedDetailsRef.current = text;
                      setBusinessDetails(text);
                    }}
                    placeholder="e.g. We supply cement, TMT steel bars, and plumbing fittings on 15-day credit across Coimbatore..."
                    placeholderTextColor={isDark ? colors.textMuted : '#94A3B8'}
                    multiline
                    numberOfLines={4}
                    textAlignVertical="top"
                    style={[styles.textAreaInput, { color: titleColor }]}
                  />

                  {listening ? (
                    <View
                      style={[
                        styles.waveStrip,
                        {
                          backgroundColor: isDark ? '#3F1D24' : '#FEF2F2',
                          borderColor: isDark ? '#7F1D1D' : '#FECACA'
                        }
                      ]}
                    >
                      <View style={styles.waveBarsGroup}>
                        {WAVE_BAR_CONFIGS.map((bar) => (
                          <VoiceWaveBar
                            key={bar.id}
                            active={listening}
                            minScale={bar.minScale}
                            maxScale={bar.maxScale}
                            delayMs={bar.delayMs}
                            volumeAnim={volumeAnim}
                            barColor="#DC2626"
                          />
                        ))}
                      </View>
                      <Text
                        style={[
                          styles.waveStatusText,
                          { color: isDark ? '#FCA5A5' : '#991B1B' }
                        ]}
                        numberOfLines={1}
                      >
                        {recordingFallback
                          ? `Recording (${activeSpeechMode.pillLabel})...`
                          : `Listening (${activeSpeechMode.pillLabel})...`}
                      </Text>
                      <TouchableOpacity
                        activeOpacity={0.85}
                        onPress={() => void toggleVoiceInput()}
                        style={styles.waveStopPill}
                        accessibilityRole="button"
                      >
                        <Text style={styles.waveStopText}>Done</Text>
                      </TouchableOpacity>
                    </View>
                  ) : null}
                </View>

                {!listening && !transcribing && businessDetails.trim().length >= 4 ? (
                  <View style={styles.polishRow}>
                    <TouchableOpacity
                      activeOpacity={0.85}
                      disabled={polishMutation.isPending}
                      onPress={() => {
                        lightTap();
                        dismissKeyboardNow();
                        polishMutation.mutate();
                      }}
                      style={[
                        styles.polishBtn,
                        {
                          backgroundColor: isDark ? '#1E3A8A' : '#EFF6FF',
                          borderColor: '#BFDBFE'
                        }
                      ]}
                      accessibilityRole="button"
                    >
                      {polishMutation.isPending ? (
                        <ActivityIndicator size="small" color="#0052CC" />
                      ) : (
                        <Sparkles size={14} strokeWidth={2.2} color="#0052CC" />
                      )}
                      <Text style={styles.polishBtnText}>
                        {polishMutation.isPending
                          ? 'Polishing with DeepSeek AI...'
                          : 'Clean up with DeepSeek AI'}
                      </Text>
                    </TouchableOpacity>
                  </View>
                ) : null}
              </View>
            </View>
          ) : null}

          {step === 2 ? (
            <View style={styles.section}>
              <Text style={[styles.title, { color: titleColor }]}>
                Language &amp; Billing Preferences
              </Text>
              <Text style={[styles.subtitle, { color: secondaryColor }]}>
                Choose how Jeenu talks to your customers and invoices in INR (₹).
              </Text>

              <View style={styles.fieldGroup}>
                <Text style={[styles.label, { color: titleColor }]}>
                  Preferred AI Language
                </Text>
                <View style={styles.langStack}>
                  {LANGUAGES.map((lang) => {
                    const selected = preferredLanguage === lang.code;
                    return (
                      <TouchableOpacity
                        key={lang.code}
                        onPress={() => {
                          lightTap();
                          setPreferredLanguage(lang.code);
                        }}
                        style={[
                          styles.langCard,
                          {
                            backgroundColor: selected
                              ? isDark
                                ? '#1E3A8A'
                                : '#EFF6FF'
                              : surface,
                            borderColor: selected ? '#0052CC' : borderColor
                          }
                        ]}
                        accessibilityRole="button"
                      >
                        <View style={styles.flexOne}>
                          <Text style={[styles.langTitle, { color: titleColor }]}>
                            {lang.label}
                          </Text>
                          <Text style={[styles.langSub, { color: secondaryColor }]}>
                            {lang.sublabel}
                          </Text>
                        </View>
                        {selected ? (
                          <Check size={18} strokeWidth={2.4} color="#0052CC" />
                        ) : null}
                      </TouchableOpacity>
                    );
                  })}
                </View>
              </View>

              <View style={styles.fieldGroup}>
                <Text style={[styles.label, { color: titleColor }]}>
                  City / Address (Optional)
                </Text>
                <TextInput
                  value={businessAddress}
                  onChangeText={setBusinessAddress}
                  placeholder="e.g. Gandhipuram, Coimbatore"
                  placeholderTextColor={isDark ? colors.textMuted : '#94A3B8'}
                  style={[
                    styles.singleInput,
                    { backgroundColor: surface, borderColor, color: titleColor }
                  ]}
                />
              </View>

              <View style={styles.fieldGroup}>
                <Text style={[styles.label, { color: titleColor }]}>
                  GSTIN (Optional)
                </Text>
                <TextInput
                  value={gstin}
                  onChangeText={setGstin}
                  placeholder="22AAAAA0000A1Z5"
                  placeholderTextColor={isDark ? colors.textMuted : '#94A3B8'}
                  autoCapitalize="characters"
                  maxLength={15}
                  style={[
                    styles.singleInput,
                    { backgroundColor: surface, borderColor, color: titleColor }
                  ]}
                />
              </View>
            </View>
          ) : null}

          {step === 3 ? (
            <View style={styles.section}>
              <Text style={[styles.title, { color: titleColor }]}>
                Direct ₹0-Fee UPI Collection
              </Text>
              <Text style={[styles.subtitle, { color: secondaryColor }]}>
                Add your UPI ID so Jeenu can send payment links straight to your bank
                account on WhatsApp.
              </Text>

              <View style={styles.fieldGroup}>
                <Text style={[styles.label, { color: titleColor }]}>
                  Business UPI ID (Optional)
                </Text>
                <View
                  style={[
                    styles.upiInputWrap,
                    { backgroundColor: surface, borderColor }
                  ]}
                >
                  <IndianRupee size={16} strokeWidth={2.2} color="#16A34A" />
                  <TextInput
                    value={upiId}
                    onChangeText={(text) => {
                      setUpiId(text);
                      if (stepError) setStepError(null);
                    }}
                    placeholder="e.g. srimurugan@okaxis"
                    placeholderTextColor={isDark ? colors.textMuted : '#94A3B8'}
                    autoCapitalize="none"
                    autoCorrect={false}
                    keyboardType="email-address"
                    style={[styles.upiInputField, { color: titleColor }]}
                  />
                </View>
              </View>

              <View
                style={[
                  styles.skillPreviewCard,
                  { backgroundColor: surface, borderColor }
                ]}
              >
                <View style={styles.skillPreviewHeader}>
                  <Sparkles size={16} strokeWidth={2.2} color="#0052CC" />
                  <Text style={[styles.skillPreviewTitle, { color: titleColor }]}>
                    Jeenu will personalize these skills for {businessName.trim()}:
                  </Text>
                </View>
                {[
                  'Voice-to-GST Invoice Drafting (₹)',
                  'Automated Direct UPI Due Follow-Ups',
                  'Hot Lead Qualification & Replies',
                  'Daily Business & Collection Brief'
                ].map((skillLabel) => (
                  <View key={skillLabel} style={styles.skillBulletRow}>
                    <View style={styles.skillBulletDot} />
                    <Text style={[styles.skillBulletText, { color: secondaryColor }]}>
                      {skillLabel}
                    </Text>
                  </View>
                ))}
              </View>
            </View>
          ) : null}

          {stepError ? <Text style={styles.errorText}>{stepError}</Text> : null}
        </ScrollView>

        <View
          style={[
            styles.bottomBar,
            { paddingBottom: Math.max(insets.bottom, 16) + 6, borderTopColor: borderColor }
          ]}
        >
          {onboardingMutation.isPending ? (
            <View style={styles.loadingBanner}>
              <ActivityIndicator size="small" color="#FFFFFF" />
              <Text style={styles.ctaButtonText}>
                Setting up Jeenu skills for your business...
              </Text>
            </View>
          ) : (
            <TouchableOpacity
              activeOpacity={0.88}
              onPress={handleNext}
              style={styles.ctaButton}
              accessibilityRole="button"
            >
              <Text style={styles.ctaButtonText}>
                {step < 3 ? 'Continue' : 'Launch Jeenu AI'}
              </Text>
              <ArrowRight size={17} strokeWidth={2.2} color="#FFFFFF" />
            </TouchableOpacity>
          )}
        </View>
      </KeyboardAvoidingView>
    </View>
  );
}

const styles = StyleSheet.create({
  screen: {
    flex: 1
  },
  flexOne: {
    flex: 1
  },
  headerRow: {
    paddingHorizontal: 18,
    paddingBottom: 12,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between'
  },
  headerBrand: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8
  },
  headerBrandText: {
    fontSize: 15,
    fontWeight: '700'
  },
  headerRight: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12
  },
  backBtn: {
    width: 38,
    height: 38,
    borderRadius: 19,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center'
  },
  stepPill: {
    backgroundColor: '#EFF6FF',
    borderRadius: 999,
    paddingHorizontal: 10,
    paddingVertical: 5,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6
  },
  stepDot: {
    width: 6,
    height: 6,
    borderRadius: 3,
    backgroundColor: '#0052CC'
  },
  stepPillText: {
    fontSize: 11.5,
    fontWeight: '700',
    color: '#0052CC'
  },
  skipText: {
    fontSize: 13,
    fontWeight: '600'
  },
  scrollContent: {
    paddingHorizontal: 20,
    paddingTop: 8,
    paddingBottom: 24
  },
  section: {
    gap: 16
  },
  title: {
    fontSize: 22,
    fontWeight: '700',
    lineHeight: 28
  },
  subtitle: {
    fontSize: 13.5,
    lineHeight: 19
  },
  fieldGroup: {
    gap: 8
  },
  label: {
    fontSize: 13,
    fontWeight: '600'
  },
  singleInput: {
    height: 48,
    borderRadius: 14,
    borderWidth: 1.2,
    paddingHorizontal: 14,
    fontSize: 14.5
  },
  chipWrap: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8
  },
  industryChip: {
    borderRadius: 999,
    borderWidth: 1,
    paddingHorizontal: 12,
    paddingVertical: 7
  },
  industryChipActive: {
    backgroundColor: '#0052CC',
    borderColor: '#0052CC'
  },
  industryChipText: {
    fontSize: 12.5,
    fontWeight: '600'
  },
  detailsHeaderRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 8
  },
  speechLangRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    alignItems: 'center',
    gap: 6
  },
  speechLangPill: {
    borderRadius: 999,
    borderWidth: 1,
    paddingHorizontal: 10,
    paddingVertical: 4
  },
  speechLangText: {
    fontSize: 11.5,
    fontWeight: '600'
  },
  micBtn: {
    borderRadius: 999,
    paddingHorizontal: 12,
    paddingVertical: 6,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6
  },
  micBtnIdle: {
    backgroundColor: '#EFF6FF',
    borderWidth: 1,
    borderColor: '#BFDBFE'
  },
  micBtnListening: {
    backgroundColor: '#DC2626'
  },
  micBtnText: {
    fontSize: 12,
    fontWeight: '700'
  },
  textAreaWrap: {
    borderRadius: 16,
    paddingHorizontal: 14,
    paddingVertical: 10,
    minHeight: 124,
    justifyContent: 'space-between',
    gap: 10
  },
  textAreaInput: {
    fontSize: 14,
    lineHeight: 20,
    minHeight: 92,
    padding: 0
  },
  waveStrip: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#FEF2F2',
    borderRadius: 12,
    paddingHorizontal: 10,
    paddingVertical: 8,
    gap: 10,
    borderWidth: 1,
    borderColor: '#FECACA'
  },
  waveBarsGroup: {
    flexDirection: 'row',
    alignItems: 'center',
    height: 24,
    gap: 3
  },
  waveBar: {
    width: 3,
    height: 22,
    borderRadius: 2
  },
  waveStatusText: {
    flex: 1,
    fontSize: 12,
    fontWeight: '600',
    color: '#991B1B'
  },
  waveStopPill: {
    backgroundColor: '#DC2626',
    borderRadius: 999,
    paddingHorizontal: 10,
    paddingVertical: 4
  },
  waveStopText: {
    color: '#FFFFFF',
    fontSize: 11.5,
    fontWeight: '700'
  },
  polishRow: {
    flexDirection: 'row',
    justifyContent: 'flex-end'
  },
  polishBtn: {
    borderRadius: 999,
    borderWidth: 1,
    paddingHorizontal: 12,
    paddingVertical: 6,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6
  },
  polishBtnText: {
    fontSize: 12,
    fontWeight: '700',
    color: '#0052CC'
  },
  langStack: {
    gap: 10
  },
  langCard: {
    borderRadius: 14,
    borderWidth: 1.2,
    paddingHorizontal: 14,
    paddingVertical: 12,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between'
  },
  langTitle: {
    fontSize: 14.5,
    fontWeight: '700'
  },
  langSub: {
    fontSize: 12,
    marginTop: 2
  },
  upiInputWrap: {
    height: 50,
    borderRadius: 14,
    borderWidth: 1.2,
    paddingHorizontal: 14,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8
  },
  upiInputField: {
    flex: 1,
    fontSize: 14.5,
    paddingVertical: 0
  },
  skillPreviewCard: {
    borderRadius: 16,
    borderWidth: 1,
    padding: 14,
    gap: 8
  },
  skillPreviewHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    marginBottom: 4
  },
  skillPreviewTitle: {
    flex: 1,
    fontSize: 13,
    fontWeight: '700'
  },
  skillBulletRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8
  },
  skillBulletDot: {
    width: 6,
    height: 6,
    borderRadius: 3,
    backgroundColor: '#16A34A'
  },
  skillBulletText: {
    fontSize: 12.5,
    fontWeight: '500'
  },
  errorText: {
    fontSize: 12.5,
    color: '#DC2626',
    marginTop: 12
  },
  bottomBar: {
    paddingHorizontal: 20,
    paddingTop: 12,
    borderTopWidth: StyleSheet.hairlineWidth
  },
  ctaButton: {
    width: '100%',
    height: 52,
    borderRadius: 26,
    backgroundColor: '#0052CC',
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8
  },
  loadingBanner: {
    width: '100%',
    height: 52,
    borderRadius: 26,
    backgroundColor: '#0052CC',
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 10
  },
  ctaButtonText: {
    color: '#FFFFFF',
    fontSize: 15,
    fontWeight: '700'
  }
});
