import { useMutation, useQueryClient } from '@tanstack/react-query';
import {
  ArrowLeft,
  ArrowRight,
  Building2,
  Check,
  IndianRupee,
  Mic,
  Square,
  Sparkles
} from 'lucide-react-native';
import React, { useCallback, useEffect, useRef, useState, type ComponentRef } from 'react';
import {
  ActivityIndicator,
  Animated,
  AppState,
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
import { SafeAreaView, useSafeAreaInsets } from 'react-native-safe-area-context';
import {
  cancelRecording,
  getRecordingMetering,
  rotateRecordingChunk,
  startRecording,
  stopRecording
} from '../../native/audioRecorder';
import { errorPulse, lightTap, successPulse } from '../../native/haptics';
import { getSpeechRecognitionModule } from '../../native/speechRecognizer';
import { ApiClientError } from '../../services/apiClient';
import { tenantService } from '../../services/tenantService';
import { useAuthStore } from '../../store/authStore';
import { useAssistantName } from '../../store/assistantNameStore';
import { useTenantStore } from '../../store/tenantStore';
import { useToastStore } from '../../store/toastStore';
import { rf } from '../../theme/responsive';
import { useAppTheme } from '../../theme/useAppTheme';
import { ChipGroup } from '../../components/onboarding/ChipGroup';
import {
  BRAND_TONE_OPTIONS,
  CUSTOMER_LANGUAGE_OPTIONS,
  CUSTOMER_TYPE_OPTIONS,
  INDUSTRY_CATEGORIES,
  PRICE_RANGE_OPTIONS,
  PRIMARY_GOAL_OPTIONS,
  SERVICE_AREA_OPTIONS,
  WORKING_HOURS_OPTIONS,
  defaultCustomerLanguages,
  normalizeIndustryCategory,
  smartDefaultsFor,
  workingHoursKey
} from '../../constants/businessIntake';
import type { PreferredLanguage } from '../../types/auth.types';
import type {
  BrandTone,
  CustomerLanguage,
  CustomerType,
  OnboardingDraftState,
  PrimaryGoal,
  ServiceArea,
  WorkingHours
} from '../../types/tenant.types';
import {
  bankDetailsSchema,
  UPI_ID_PATTERN
} from '../../validations/recovery.validation';

const INDUSTRIES = INDUSTRY_CATEGORIES;

interface IntakeState {
  productsOrServices: string;
  priceRange: string | null;
  customerType: CustomerType | null;
  serviceArea: ServiceArea | null;
  primaryGoal: PrimaryGoal | null;
  customerLanguages: CustomerLanguage[];
  brandTone: BrandTone | null;
  workingHours: WorkingHours | null;
  paymentLink: string;
}

type IntakeField = keyof IntakeState;

function intakeWithIndustryDefaults(
  current: IntakeState,
  category: string,
  touched: ReadonlySet<IntakeField>
): IntakeState {
  const defaults = smartDefaultsFor(category);
  return {
    ...current,
    customerType: touched.has('customerType') ? current.customerType : defaults.customerType,
    serviceArea: touched.has('serviceArea') ? current.serviceArea : defaults.serviceArea,
    primaryGoal: touched.has('primaryGoal') ? current.primaryGoal : defaults.primaryGoal,
    brandTone: touched.has('brandTone') ? current.brandTone : defaults.brandTone,
    workingHours: touched.has('workingHours') ? current.workingHours : defaults.workingHours
  };
}

function intakeDraftPayload(intake: IntakeState) {
  return {
    productsOrServices: intake.productsOrServices,
    priceRange: intake.priceRange ?? '',
    customerType: intake.customerType,
    serviceArea: intake.serviceArea,
    primaryGoal: intake.primaryGoal,
    customerLanguages: intake.customerLanguages,
    brandTone: intake.brandTone,
    workingHours: intake.workingHours,
    paymentLink: intake.paymentLink
  };
}

const PAYMENT_LINK_PATTERN = /^(https:\/\/|upi:\/\/)\S+$/i;

/** Saved answers win; anything still empty gets the category's smart default. */
function hydrateIntakeFromDraft(
  draft: OnboardingDraftState,
  category: string,
  touched: Set<IntakeField>
): IntakeState {
  const stored: IntakeState = {
    productsOrServices: draft.productsOrServices ?? '',
    priceRange: draft.priceRange?.trim() ? draft.priceRange : null,
    customerType: draft.customerType ?? null,
    serviceArea: draft.serviceArea ?? null,
    primaryGoal: draft.primaryGoal ?? null,
    customerLanguages: draft.customerLanguages ?? [],
    brandTone: draft.brandTone ?? null,
    workingHours: draft.workingHours ?? null,
    paymentLink: draft.paymentLink ?? ''
  };
  (Object.keys(stored) as IntakeField[]).forEach((field) => {
    const value = stored[field];
    if (Array.isArray(value) ? value.length > 0 : Boolean(value)) touched.add(field);
  });
  const withDefaults = intakeWithIndustryDefaults(stored, category, touched);
  return withDefaults.customerLanguages.length > 0
    ? withDefaults
    : {
        ...withDefaults,
        customerLanguages: defaultCustomerLanguages(draft.preferredLanguage, `${draft.city} ${draft.state}`)
      };
}

const COUNTRIES: Array<{ name: string; defaultCurrency: string }> = [
  { name: 'India', defaultCurrency: 'INR' },
  { name: 'UAE', defaultCurrency: 'AED' },
  { name: 'Singapore', defaultCurrency: 'SGD' },
  { name: 'United States', defaultCurrency: 'USD' },
  { name: 'United Kingdom', defaultCurrency: 'GBP' }
];

const CURRENCIES = ['INR', 'AED', 'SGD', 'USD', 'GBP'] as const;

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
  label: string;
  sublabel: string;
}> = [
  {
    code: 'auto',
    label: 'Auto (Match User)',
    sublabel: 'Reply in whichever language the user speaks or writes'
  },
  { code: 'en', label: 'English', sublabel: 'Indian Business English' },
  { code: 'ta', label: 'Tamil (தமிழ்)', sublabel: 'Tamil & bilingual' },
  { code: 'hi', label: 'Hindi (हिन्दी)', sublabel: 'Hindi & Hinglish' }
];

const WAVE_BAR_CONFIGS = [
  { id: 'w1', minScale: 0.24, maxScale: 0.72, delayMs: 0 },
  { id: 'w2', minScale: 0.34, maxScale: 0.94, delayMs: 80 },
  { id: 'w3', minScale: 0.28, maxScale: 1.0, delayMs: 160 },
  { id: 'w4', minScale: 0.4, maxScale: 0.86, delayMs: 50 },
  { id: 'w5', minScale: 0.28, maxScale: 0.98, delayMs: 130 },
  { id: 'w6', minScale: 0.42, maxScale: 1.0, delayMs: 200 },
  { id: 'w7', minScale: 0.32, maxScale: 0.88, delayMs: 40 },
  { id: 'w8', minScale: 0.26, maxScale: 0.96, delayMs: 150 },
  { id: 'w9', minScale: 0.36, maxScale: 0.78, delayMs: 100 },
  { id: 'w10', minScale: 0.24, maxScale: 0.9, delayMs: 180 },
  { id: 'w11', minScale: 0.28, maxScale: 0.68, delayMs: 65 }
] as const;

const VAD_SPEECH_DB_THRESHOLD = -34;
const VAD_PAUSE_ROTATE_MS = 750;
const VAD_MAX_CHUNK_MS = 5000;
const VAD_POLL_MS = 100;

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
          duration: 260,
          easing: Easing.inOut(Easing.ease),
          useNativeDriver: true
        }),
        Animated.timing(waveAnim, {
          toValue: minScale,
          duration: 260,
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

export function OnboardingScreen(_props: OnboardingScreenProps): React.JSX.Element {
  const insets = useSafeAreaInsets();
  const assistantName = useAssistantName();
  const queryClient = useQueryClient();
  const { isDark, colors } = useAppTheme();
  const profile = useAuthStore((s) => s.profile);
  const updateProfile = useAuthStore((s) => s.updateProfile);
  const tenants = useTenantStore((s) => s.tenants);
  const activeTenant = useTenantStore((s) => s.activeTenant);
  const setTenants = useTenantStore((s) => s.setTenants);
  const showToast = useToastStore((s) => s.showToast);

  const initialStep =
    activeTenant?.onboardingStep === 2 || activeTenant?.onboardingStep === 3
      ? activeTenant.onboardingStep
      : 1;
  const [step, setStep] = useState<1 | 2 | 3>(initialStep);
  const [keyboardVisible, setKeyboardVisible] = useState(false);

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

  const isInitialPlaceholderName =
    Boolean(activeTenant) &&
    !activeTenant?.onboardingCompleted &&
    activeTenant?.onboardingStep !== 2 &&
    activeTenant?.onboardingStep !== 3 &&
    activeTenant?.businessCategory === 'General' &&
    !activeTenant?.businessDetails &&
    Boolean(activeTenant?.businessName.endsWith("'s Business"));

  const rawProfileName = profile?.fullName?.trim() ?? '';
  const [ownerName, setOwnerName] = useState(
    rawProfileName === 'User' ? '' : rawProfileName
  );
  const defaultName =
    activeTenant && !isInitialPlaceholderName ? activeTenant.businessName : '';
  const [businessName, setBusinessName] = useState(defaultName);
  const [industry, setIndustry] = useState<string>(
    normalizeIndustryCategory(activeTenant?.businessCategory)
  );
  const [businessDetails, setBusinessDetails] = useState(
    activeTenant?.businessDetails ?? ''
  );

  const [country, setCountry] = useState(activeTenant?.country?.trim() || 'India');
  const [currencyCode, setCurrencyCode] = useState(
    activeTenant?.currencyCode?.trim() || 'INR'
  );
  const [city, setCity] = useState(activeTenant?.city ?? '');
  const [stateRegion, setStateRegion] = useState(activeTenant?.state ?? '');
  const [businessPhone, setBusinessPhone] = useState(
    activeTenant?.businessPhone ?? ''
  );

  const [preferredLanguage, setPreferredLanguage] = useState<PreferredLanguage>(
    profile?.preferredLanguage ?? 'auto'
  );
  const [speechMode, setSpeechMode] = useState<SpeechMode>('auto');
  const [taxId, setTaxId] = useState(activeTenant?.gstin ?? '');
  const [upiId, setUpiId] = useState(activeTenant?.upiId ?? '');
  const [bankAccountHolder, setBankAccountHolder] = useState(
    activeTenant?.bankAccountHolder ?? ''
  );
  const [bankName, setBankName] = useState(activeTenant?.bankName ?? '');
  const [bankAccountNumber, setBankAccountNumber] = useState(
    activeTenant?.bankAccountNumber ?? ''
  );
  const [bankIfscCode, setBankIfscCode] = useState(activeTenant?.bankIfscCode ?? '');

  const intakeTouchedRef = useRef<Set<IntakeField>>(new Set());
  const [intake, setIntake] = useState<IntakeState>(() =>
    intakeWithIndustryDefaults(
      {
        productsOrServices: '',
        priceRange: null,
        customerType: null,
        serviceArea: null,
        primaryGoal: null,
        customerLanguages: defaultCustomerLanguages(
          profile?.preferredLanguage ?? 'auto',
          `${activeTenant?.city ?? ''} ${activeTenant?.state ?? ''}`
        ),
        brandTone: null,
        workingHours: null,
        paymentLink: ''
      },
      normalizeIndustryCategory(activeTenant?.businessCategory),
      new Set()
    )
  );

  const updateIntake = useCallback(<K extends IntakeField>(field: K, value: IntakeState[K]): void => {
    hasLocalEditsRef.current = true;
    intakeTouchedRef.current.add(field);
    setIntake((prev) => ({ ...prev, [field]: value }));
  }, []);

  const toggleCustomerLanguage = useCallback((value: CustomerLanguage): void => {
    hasLocalEditsRef.current = true;
    intakeTouchedRef.current.add('customerLanguages');
    setIntake((prev) => {
      const has = prev.customerLanguages.includes(value);
      const next = has ? prev.customerLanguages.filter((l) => l !== value) : [...prev.customerLanguages, value];
      return { ...prev, customerLanguages: next.length > 0 ? next : prev.customerLanguages };
    });
  }, []);

  useEffect(() => {
    setIntake((prev) => intakeWithIndustryDefaults(prev, industry, intakeTouchedRef.current));
  }, [industry]);

  useEffect(() => {
    if (intakeTouchedRef.current.has('customerLanguages')) return;
    setIntake((prev) => ({
      ...prev,
      customerLanguages: defaultCustomerLanguages(preferredLanguage, `${city} ${stateRegion}`)
    }));
  }, [preferredLanguage, city, stateRegion]);

  const [touched, setTouched] = useState<Record<string, boolean>>({});
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [syncState, setSyncState] = useState<'idle' | 'saving' | 'saved'>('idle');

  const [listening, setListening] = useState(false);
  const [recordingFallback, setRecordingFallback] = useState(false);
  const [pendingChunks, setPendingChunks] = useState(0);
  const [interimText, setInterimText] = useState('');

  const ownerNameInputRef = useRef<ComponentRef<typeof TextInput> | null>(null);
  const businessNameInputRef = useRef<ComponentRef<typeof TextInput> | null>(null);
  const detailsInputRef = useRef<ComponentRef<typeof TextInput> | null>(null);
  const committedDetailsRef = useRef(businessDetails);
  const interimTextRef = useRef('');
  const speechModeRef = useRef<SpeechMode>(speechMode);
  const draftHydratedRef = useRef(false);
  const hasLocalEditsRef = useRef(false);
  const lastSavedSnapshotRef = useRef<string>('');
  const saveTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const uploadQueueRef = useRef<Promise<void>>(Promise.resolve());
  const rotatingChunkRef = useRef(false);
  const chunkHasSpeechRef = useRef(false);
  const chunkSpeechFramesRef = useRef(0);
  const chunkSilenceMsRef = useRef(0);
  const chunkAgeMsRef = useRef(0);

  const pulseAnim = useRef(new Animated.Value(1)).current;
  const volumeAnim = useRef(new Animated.Value(0.85)).current;

  const markTouched = useCallback((field: string): void => {
    setTouched((prev) => (prev[field] ? prev : { ...prev, [field]: true }));
  }, []);

  useEffect(() => {
    speechModeRef.current = speechMode;
  }, [speechMode]);

  const commitTranscriptSegment = useCallback((segment: string): void => {
    const cleaned = segment.trim();
    if (!cleaned) {
      return;
    }
    hasLocalEditsRef.current = true;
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
    ownerNameInputRef.current?.blur();
    businessNameInputRef.current?.blur();
    detailsInputRef.current?.blur();
    Keyboard.dismiss();
  }, []);

  const latestDraftPayload = {
    ownerName,
    businessName,
    industry,
    businessDetails,
    country,
    city,
    state: stateRegion,
    businessPhone,
    currencyCode,
    preferredLanguage,
    gstin: taxId.toUpperCase(),
    upiId,
    bankName,
    bankAccountHolder,
    bankAccountNumber,
    bankIfscCode: bankIfscCode.toUpperCase(),
    ...intakeDraftPayload(intake),
    onboardingStep: step
  };
  const latestDraftRef = useRef(latestDraftPayload);
  latestDraftRef.current = latestDraftPayload;

  const persistDraftNow = useCallback(async (): Promise<void> => {
    if (!draftHydratedRef.current) {
      return;
    }
    const payload = latestDraftRef.current;
    const snapshot = JSON.stringify(payload);
    if (snapshot === lastSavedSnapshotRef.current) {
      return;
    }

    setSyncState('saving');
    try {
      await tenantService.saveOnboardingDraft(payload);
      lastSavedSnapshotRef.current = snapshot;
      const store = useTenantStore.getState();
      if (store.activeTenantId) {
        store.setTenants(
          store.tenants.map((item) =>
            item.id === store.activeTenantId
              ? {
                  ...item,
                  businessName: payload.businessName.trim() || item.businessName,
                  businessCategory: payload.industry,
                  businessDetails: payload.businessDetails.trim() || null,
                  country: payload.country.trim() || 'India',
                  city: payload.city.trim() || null,
                  state: payload.state.trim() || null,
                  businessPhone: payload.businessPhone.trim() || null,
                  currencyCode: payload.currencyCode.trim() || 'INR',
                  gstin: payload.gstin.trim() || null,
                  upiId: payload.upiId.trim() || null,
                  bankName: payload.bankName.trim() || null,
                  bankAccountHolder: payload.bankAccountHolder.trim() || null,
                  bankAccountNumber: payload.bankAccountNumber.trim() || null,
                  bankIfscCode: payload.bankIfscCode.trim() || null,
                  onboardingStep: payload.onboardingStep,
                  onboardingCompleted: false
                }
              : item
          ),
          store.activeTenantId
        );
      }
      setSyncState('saved');
    } catch {
      setSyncState('idle');
    }
  }, []);

  useEffect(() => {
    let cancelled = false;
    void tenantService
      .getOnboardingDraft()
      .then((draft) => {
        if (cancelled || hasLocalEditsRef.current) {
          return;
        }
        const safeStep =
          draft.onboardingStep === 2 || draft.onboardingStep === 3
            ? draft.onboardingStep
            : 1;
        setStep(safeStep);
        const hydratedIndustry = normalizeIndustryCategory(draft.industry);
        const hydratedIntake = hydrateIntakeFromDraft(draft, hydratedIndustry, intakeTouchedRef.current);
        setIntake(hydratedIntake);
        setOwnerName(draft.ownerName ?? '');
        setBusinessName(draft.businessName);
        setIndustry(hydratedIndustry);
        setBusinessDetails(draft.businessDetails);
        committedDetailsRef.current = draft.businessDetails;
        setCountry(draft.country || 'India');
        setCurrencyCode(draft.currencyCode || 'INR');
        setCity(draft.city ?? '');
        setStateRegion(draft.state ?? '');
        setBusinessPhone(draft.businessPhone ?? '');
        setPreferredLanguage(draft.preferredLanguage);
        setTaxId(draft.gstin);
        setUpiId(draft.upiId);
        setBankName(draft.bankName);
        setBankAccountHolder(draft.bankAccountHolder);
        setBankAccountNumber(draft.bankAccountNumber);
        setBankIfscCode(draft.bankIfscCode);
        lastSavedSnapshotRef.current = JSON.stringify({
          ownerName: draft.ownerName ?? '',
          businessName: draft.businessName,
          industry: hydratedIndustry,
          businessDetails: draft.businessDetails,
          country: draft.country || 'India',
          city: draft.city ?? '',
          state: draft.state ?? '',
          businessPhone: draft.businessPhone ?? '',
          currencyCode: draft.currencyCode || 'INR',
          preferredLanguage: draft.preferredLanguage,
          gstin: draft.gstin.toUpperCase(),
          upiId: draft.upiId,
          bankName: draft.bankName,
          bankAccountHolder: draft.bankAccountHolder,
          bankAccountNumber: draft.bankAccountNumber,
          bankIfscCode: draft.bankIfscCode.toUpperCase(),
          ...intakeDraftPayload(hydratedIntake),
          onboardingStep: safeStep
        });
      })
      .catch(() => undefined)
      .finally(() => {
        if (!cancelled) {
          if (!lastSavedSnapshotRef.current) {
            lastSavedSnapshotRef.current = JSON.stringify(latestDraftRef.current);
          }
          draftHydratedRef.current = true;
        }
      });

    return () => {
      cancelled = true;
    };
  }, []);

  const draftSignature = JSON.stringify(latestDraftPayload);

  useEffect(() => {
    if (!draftHydratedRef.current) {
      return;
    }
    if (draftSignature === lastSavedSnapshotRef.current) {
      return;
    }
    if (saveTimerRef.current) {
      clearTimeout(saveTimerRef.current);
    }
    saveTimerRef.current = setTimeout(() => {
      saveTimerRef.current = null;
      void persistDraftNow();
    }, 650);

    return () => {
      if (saveTimerRef.current) {
        clearTimeout(saveTimerRef.current);
        saveTimerRef.current = null;
      }
    };
  }, [draftSignature, persistDraftNow]);

  useEffect(() => {
    const subscription = AppState.addEventListener('change', (nextState) => {
      if (nextState === 'background' || nextState === 'inactive') {
        if (saveTimerRef.current) {
          clearTimeout(saveTimerRef.current);
          saveTimerRef.current = null;
        }
        void persistDraftNow();
      }
    });

    return () => {
      subscription.remove();
      if (saveTimerRef.current) {
        clearTimeout(saveTimerRef.current);
        saveTimerRef.current = null;
      }
      void persistDraftNow();
    };
  }, [persistDraftNow]);

  const enqueueChunkTranscription = useCallback(
    (audioUri: string, mimeType: string): void => {
      setPendingChunks((count) => count + 1);
      const selectedMode =
        SPEECH_MODES.find((item) => item.mode === speechModeRef.current) ?? SPEECH_MODES[0]!;

      uploadQueueRef.current = uploadQueueRef.current
        .then(async () => {
          try {
            const { transcript } = await tenantService.transcribeOnboardingAudio(
              audioUri,
              mimeType,
              selectedMode.whisperLang
            );
            if (transcript.trim()) {
              commitTranscriptSegment(transcript);
            }
          } catch (error) {
            if (error instanceof ApiClientError && error.code === 'SPEECH_UNCLEAR_AUDIO') {
              return;
            }
            showToast({
              type: 'error',
              message:
                error instanceof Error
                  ? error.message
                  : 'Unable to transcribe audio slice.'
            });
          }
        })
        .finally(() => {
          setPendingChunks((count) => Math.max(0, count - 1));
        });
    },
    [commitTranscriptSegment, showToast]
  );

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
          toValue: 1.14,
          duration: 520,
          easing: Easing.inOut(Easing.ease),
          useNativeDriver: true
        }),
        Animated.timing(pulseAnim, {
          toValue: 1,
          duration: 520,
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
      const normalized = Math.max(0.65, Math.min(1.4, 0.72 + (event.value + 2) / 14));
      Animated.timing(volumeAnim, {
        toValue: normalized,
        duration: 85,
        useNativeDriver: true
      }).start();
    });

    const errorSub = speechMod.addListener('error', (event) => {
      flushPendingInterim();
      setListening(false);
      if (event.error === 'not-allowed' || event.error === 'service-not-allowed') {
        showToast({
          type: 'error',
          message: 'Speech permission denied. Please enable Microphone & Google Speech.'
        });
      } else if (event.error === 'network') {
        showToast({
          type: 'error',
          message: 'Network error during speech recognition.'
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

    chunkHasSpeechRef.current = false;
    chunkSpeechFramesRef.current = 0;
    chunkSilenceMsRef.current = 0;
    chunkAgeMsRef.current = 0;

    const timer = setInterval(() => {
      const db = getRecordingMetering();
      chunkAgeMsRef.current += VAD_POLL_MS;

      if (db !== null) {
        const clamped = Math.max(-55, Math.min(0, db));
        const normalized = 0.65 + ((clamped + 55) / 55) * 0.85;
        Animated.timing(volumeAnim, {
          toValue: normalized,
          duration: 80,
          useNativeDriver: true
        }).start();

        if (db > VAD_SPEECH_DB_THRESHOLD) {
          chunkSpeechFramesRef.current += 1;
          if (chunkSpeechFramesRef.current >= 2) {
            chunkHasSpeechRef.current = true;
          }
          chunkSilenceMsRef.current = 0;
        } else {
          chunkSilenceMsRef.current += VAD_POLL_MS;
        }
      } else if (chunkAgeMsRef.current >= 1000) {
        chunkHasSpeechRef.current = true;
      }

      const shouldRotate =
        !rotatingChunkRef.current &&
        chunkHasSpeechRef.current &&
        (chunkSilenceMsRef.current >= VAD_PAUSE_ROTATE_MS ||
          chunkAgeMsRef.current >= VAD_MAX_CHUNK_MS);

      if (shouldRotate) {
        rotatingChunkRef.current = true;
        chunkHasSpeechRef.current = false;
        chunkSpeechFramesRef.current = 0;
        chunkSilenceMsRef.current = 0;
        chunkAgeMsRef.current = 0;

        void rotateRecordingChunk()
          .then((chunk) => {
            if (chunk) {
              enqueueChunkTranscription(chunk.uri, chunk.mimeType);
            }
          })
          .catch(() => undefined)
          .finally(() => {
            rotatingChunkRef.current = false;
          });
      }
    }, VAD_POLL_MS);

    return () => clearInterval(timer);
  }, [enqueueChunkTranscription, listening, recordingFallback, volumeAnim]);

  const toggleVoiceInput = async (): Promise<void> => {
    lightTap();
    dismissKeyboardNow();
    markTouched('businessDetails');

    const speechMod = getSpeechRecognitionModule();

    if (listening && recordingFallback) {
      const hadFinalSpeech = chunkHasSpeechRef.current || chunkAgeMsRef.current >= 700;
      setListening(false);
      setRecordingFallback(false);

      if (hadFinalSpeech) {
        try {
          const audio = await stopRecording();
          enqueueChunkTranscription(audio.uri, audio.mimeType);
        } catch {
          await cancelRecording().catch(() => undefined);
        }
      } else {
        await cancelRecording().catch(() => undefined);
      }
      return;
    }

    if (listening) {
      flushPendingInterim();
      try {
        speechMod?.stop();
      } catch {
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
            message: 'Microphone permission is required for voice input.'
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
            : 'Voice input unavailable on this device.'
      });
    }
  };

  const displayedDetailsValue =
    listening && interimText
      ? `${committedDetailsRef.current.trim()} ${interimText}`.trim()
      : businessDetails;

  const trimmedOwnerName = ownerName.trim();
  const trimmedBusinessName = businessName.trim();
  const trimmedDetails = displayedDetailsValue.trim();
  const trimmedCity = city.trim();
  const trimmedState = stateRegion.trim();
  const trimmedPhoneDigits = businessPhone.replace(/\D/g, '');
  const trimmedUpi = upiId.trim();

  const hasAnyBankInput = Boolean(
    bankAccountHolder.trim() ||
      bankName.trim() ||
      bankAccountNumber.trim() ||
      bankIfscCode.trim()
  );
  const bankParsed = hasAnyBankInput
    ? bankDetailsSchema.safeParse({
        ...(bankAccountHolder.trim()
          ? { bankAccountHolder: bankAccountHolder.trim() }
          : {}),
        ...(bankName.trim() ? { bankName: bankName.trim() } : {}),
        ...(bankAccountNumber.trim()
          ? { bankAccountNumber: bankAccountNumber.trim() }
          : {}),
        ...(bankIfscCode.trim()
          ? { bankIfscCode: bankIfscCode.trim().toUpperCase() }
          : {})
      })
    : null;

  const isUpiValid = !trimmedUpi || UPI_ID_PATTERN.test(trimmedUpi);
  const isBankValid = !bankParsed || bankParsed.success;
  const isPhoneValid = !businessPhone.trim() || trimmedPhoneDigits.length >= 7;

  const isStep1Valid =
    trimmedOwnerName.length >= 2 &&
    trimmedBusinessName.length >= 2 &&
    industry.trim().length > 0 &&
    trimmedDetails.length >= 10;

  const isStep2Valid =
    country.trim().length > 0 &&
    currencyCode.trim().length >= 3 &&
    trimmedCity.length >= 2 &&
    trimmedState.length >= 2 &&
    isPhoneValid;

  const trimmedPaymentLink = intake.paymentLink.trim();
  const isPaymentLinkValid = !trimmedPaymentLink || PAYMENT_LINK_PATTERN.test(trimmedPaymentLink);

  const isStep3Valid =
    Boolean(preferredLanguage) &&
    isUpiValid &&
    isBankValid &&
    isPaymentLinkValid &&
    intake.customerLanguages.length > 0;

  const isCurrentStepValid =
    step === 1 ? isStep1Valid : step === 2 ? isStep2Valid : isStep3Valid;

  const ownerNameHint =
    touched['ownerName'] && trimmedOwnerName.length < 2
      ? 'Enter at least 2 characters'
      : null;
  const businessNameHint =
    touched['businessName'] && trimmedBusinessName.length < 2
      ? 'Enter at least 2 characters'
      : null;
  const detailsHint =
    touched['businessDetails'] && !listening && trimmedDetails.length < 10
      ? `Add at least ${Math.max(1, 10 - trimmedDetails.length)} more characters (${trimmedDetails.length}/10)`
      : null;
  const cityHint =
    touched['city'] && trimmedCity.length < 2
      ? 'Enter your city (at least 2 characters)'
      : null;
  const stateHint =
    touched['state'] && trimmedState.length < 2
      ? 'Enter your state (at least 2 characters)'
      : null;
  const phoneHint =
    touched['businessPhone'] && !isPhoneValid
      ? 'Enter at least 7 digits or leave empty'
      : null;
  const upiHint =
    (touched['upiId'] || trimmedUpi.length > 0) && !isUpiValid
      ? 'Enter a valid UPI ID (e.g. business@okaxis)'
      : null;
  const bankHint =
    touched['bank'] && bankParsed && !bankParsed.success
      ? bankParsed.error.issues[0]?.message ?? 'Invalid bank details'
      : null;
  const paymentLinkHint =
    trimmedPaymentLink && !isPaymentLinkValid ? 'Link must start with https:// (e.g. your Razorpay / PhonePe link)' : null;
  const chipColors = {
    title: isDark ? colors.textPrimary : '#0F172A',
    secondary: isDark ? colors.textSecondary : '#64748B',
    surface: isDark ? colors.surface : '#F8FAFC',
    border: isDark ? colors.border : '#CBD5E1'
  };

  const onboardingMutation = useMutation({
    mutationFn: () => {
      const combinedAddress = [trimmedCity, trimmedState, country.trim()]
        .filter(Boolean)
        .join(', ');
      return tenantService.completeOnboarding({
        ownerName: trimmedOwnerName,
        businessName: trimmedBusinessName,
        industry,
        businessDetails: trimmedDetails,
        country: country.trim(),
        city: trimmedCity,
        state: trimmedState,
        ...(businessPhone.trim() ? { businessPhone: businessPhone.trim() } : {}),
        preferredLanguage,
        currencyCode,
        ...(taxId.trim() ? { gstin: taxId.trim().toUpperCase() } : {}),
        ...(combinedAddress ? { businessAddress: combinedAddress } : {}),
        ...(trimmedUpi ? { upiId: trimmedUpi } : {}),
        ...(bankName.trim() ? { bankName: bankName.trim() } : {}),
        ...(bankAccountHolder.trim()
          ? { bankAccountHolder: bankAccountHolder.trim() }
          : {}),
        ...(bankAccountNumber.trim()
          ? { bankAccountNumber: bankAccountNumber.trim() }
          : {}),
        ...(bankIfscCode.trim()
          ? { bankIfscCode: bankIfscCode.trim().toUpperCase() }
          : {}),
        ...(intake.productsOrServices.trim() ? { productsOrServices: intake.productsOrServices.trim() } : {}),
        ...(intake.priceRange ? { priceRange: intake.priceRange } : {}),
        ...(intake.customerType ? { customerType: intake.customerType } : {}),
        ...(intake.serviceArea ? { serviceArea: intake.serviceArea } : {}),
        ...(intake.primaryGoal ? { primaryGoal: intake.primaryGoal } : {}),
        customerLanguages: intake.customerLanguages,
        ...(intake.brandTone ? { brandTone: intake.brandTone } : {}),
        ...(intake.workingHours ? { workingHours: intake.workingHours } : {}),
        ...(trimmedPaymentLink ? { paymentLink: trimmedPaymentLink } : {})
      });
    },
    onSuccess: async (res) => {
      successPulse();
      updateProfile(res.user);

      const updatedSummary = {
        id: res.tenant.id,
        businessName: res.tenant.businessName,
        gstin: res.tenant.gstin,
        businessAddress: res.tenant.businessAddress,
        country: res.tenant.country,
        city: res.tenant.city,
        state: res.tenant.state,
        businessPhone: res.tenant.businessPhone,
        currencyCode: res.tenant.currencyCode,
        businessCategory: res.tenant.businessCategory,
        businessDetails: res.tenant.businessDetails,
        upiId: res.tenant.upiId,
        upiPayeeName: res.tenant.upiPayeeName,
        bankName: res.tenant.bankName,
        bankAccountHolder: res.tenant.bankAccountHolder,
        bankAccountNumber: res.tenant.bankAccountNumber,
        bankIfscCode: res.tenant.bankIfscCode,
        onboardingStep: 3,
        onboardingCompleted: true,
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
        queryClient.invalidateQueries({ queryKey: ['oauth-connections'] }),
        queryClient.invalidateQueries({ queryKey: ['blueprint'] }),
        queryClient.invalidateQueries({ queryKey: ['workflows'] })
      ]);

      showToast({
        type: 'success',
        message: res.setup
          ? `${assistantName} is ready for ${res.tenant.businessName}: ${res.setup.workflows.total} automations installed`
          : `Workspace ready for ${res.tenant.businessName}`
      });
    },
    onError: (error: Error) => {
      errorPulse();
      setSubmitError(error.message);
      showToast({ type: 'error', message: error.message });
    }
  });

  const handleNext = (): void => {
    if (!isCurrentStepValid || onboardingMutation.isPending) {
      return;
    }

    lightTap();
    dismissKeyboardNow();
    hasLocalEditsRef.current = true;
    setSubmitError(null);

    if (step === 1) {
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
      setStep(2);
      return;
    }

    if (step === 2) {
      setStep(3);
      return;
    }

    onboardingMutation.mutate();
  };

  const activeSpeechMode =
    SPEECH_MODES.find((item) => item.mode === speechMode) ?? SPEECH_MODES[0]!;

  const bg = isDark ? colors.canvas : '#FFFFFF';
  const surface = isDark ? colors.surface : '#F8FAFC';
  const cardBg = isDark ? colors.elevated : '#FFFFFF';
  const titleColor = isDark ? colors.textPrimary : '#0F172A';
  const secondaryColor = isDark ? colors.textSecondary : '#64748B';
  const borderColor = isDark ? colors.border : '#CBD5E1';
  const disabledBg = isDark ? '#27272A' : '#CBD5E1';
  const disabledText = '#64748B';

  return (
    <SafeAreaView
      edges={['left', 'right']}
      style={[styles.screen, { backgroundColor: bg, paddingTop: Math.max(insets.top, 8) + 4 }]}
    >
      <View style={styles.headerRow}>
        {step > 1 ? (
          <TouchableOpacity
            onPress={() => {
              lightTap();
              hasLocalEditsRef.current = true;
              setSubmitError(null);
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

        <View style={styles.headerRightGroup}>
          {syncState !== 'idle' ? (
            <Text style={[styles.syncLabel, { color: secondaryColor }]}>
              {syncState === 'saving' ? 'Saving...' : 'Saved'}
            </Text>
          ) : null}
          <View style={styles.stepPill}>
            <View style={styles.stepDot} />
            <Text style={styles.stepPillText}>Step {step} of 3</Text>
          </View>
        </View>
      </View>

      <View style={styles.progressSection}>
        <View
          style={[
            styles.progressTrack,
            { backgroundColor: isDark ? '#27272A' : '#E2E8F0' }
          ]}
        >
          <View
            style={[
              styles.progressFill,
              { width: `${Math.round((step / 3) * 100)}%` }
            ]}
          />
        </View>
        <Text style={[styles.progressCaption, { color: secondaryColor }]}>
          Step {step} of 3 · {step === 1 ? 'Business Info' : step === 2 ? 'Region & Contact' : 'AI Preview & Payments'}
        </Text>
      </View>

      <KeyboardAvoidingView
        style={styles.flexOne}
        behavior="padding"
      >
        <ScrollView
          style={styles.flexOne}
          contentContainerStyle={styles.scrollContent}
          keyboardShouldPersistTaps="handled"
          showsVerticalScrollIndicator={false}
        >
          {step === 1 ? (
            <View style={styles.section}>
              <View style={styles.fieldGroup}>
                <Text style={[styles.label, { color: titleColor }]}>Your Name *</Text>
                <TextInput
                  ref={ownerNameInputRef}
                  value={ownerName}
                  onChangeText={(text) => {
                    hasLocalEditsRef.current = true;
                    setOwnerName(text);
                    if (submitError) setSubmitError(null);
                  }}
                  onBlur={() => markTouched('ownerName')}
                  placeholder="e.g. Muruganandham"
                  placeholderTextColor={isDark ? colors.textMuted : '#94A3B8'}
                  style={[
                    styles.singleInput,
                    {
                      backgroundColor: surface,
                      borderColor: ownerNameHint ? '#DC2626' : borderColor,
                      color: titleColor
                    }
                  ]}
                />
                {ownerNameHint ? <Text style={styles.hintError}>{ownerNameHint}</Text> : null}
              </View>

              <View style={styles.fieldGroup}>
                <Text style={[styles.label, { color: titleColor }]}>Business Name *</Text>
                <TextInput
                  ref={businessNameInputRef}
                  value={businessName}
                  onChangeText={(text) => {
                    hasLocalEditsRef.current = true;
                    setBusinessName(text);
                    if (submitError) setSubmitError(null);
                  }}
                  onBlur={() => markTouched('businessName')}
                  placeholder="e.g. Sri Murugan Hardware"
                  placeholderTextColor={isDark ? colors.textMuted : '#94A3B8'}
                  style={[
                    styles.singleInput,
                    {
                      backgroundColor: surface,
                      borderColor: businessNameHint ? '#DC2626' : borderColor,
                      color: titleColor
                    }
                  ]}
                />
                {businessNameHint ? (
                  <Text style={styles.hintError}>{businessNameHint}</Text>
                ) : null}
              </View>

              <View style={styles.fieldGroup}>
                <Text style={[styles.label, { color: titleColor }]}>Industry *</Text>
                <View style={styles.chipWrap}>
                  {INDUSTRIES.map((item) => {
                    const selected = industry === item;
                    return (
                      <TouchableOpacity
                        key={item}
                        onPress={() => {
                          lightTap();
                          hasLocalEditsRef.current = true;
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
                <Text style={[styles.label, { color: titleColor }]}>
                  About Your Business *
                </Text>

                <View style={styles.speechLangRow}>
                  {SPEECH_MODES.map((item) => {
                    const selected = speechMode === item.mode;
                    return (
                      <TouchableOpacity
                        key={item.mode}
                        disabled={listening}
                        onPress={() => {
                          lightTap();
                          hasLocalEditsRef.current = true;
                          setSpeechMode(item.mode);
                          if (
                            item.mode === 'auto' ||
                            item.mode === 'en' ||
                            item.mode === 'ta' ||
                            item.mode === 'hi'
                          ) {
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
                      borderColor: listening
                        ? '#DC2626'
                        : detailsHint
                          ? '#DC2626'
                          : borderColor,
                      borderWidth: listening ? 1.8 : 1.2
                    }
                  ]}
                >
                  <TextInput
                    ref={detailsInputRef}
                    value={displayedDetailsValue}
                    editable={!listening}
                    onChangeText={(text) => {
                      hasLocalEditsRef.current = true;
                      committedDetailsRef.current = text;
                      setBusinessDetails(text);
                    }}
                    onBlur={() => markTouched('businessDetails')}
                    placeholder="Tap the mic button below and speak, or type min 10 chars..."
                    placeholderTextColor={isDark ? colors.textMuted : '#94A3B8'}
                    multiline
                    numberOfLines={4}
                    textAlignVertical="top"
                    style={[styles.textAreaInput, { color: titleColor }]}
                  />

                  {listening || pendingChunks > 0 ? (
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
                        {listening
                          ? pendingChunks > 0
                            ? `Listening & typing (${activeSpeechMode.pillLabel})...`
                            : `Listening (${activeSpeechMode.pillLabel})...`
                          : 'Finishing transcript...'}
                      </Text>
                    </View>
                  ) : null}
                </View>
                {detailsHint ? <Text style={styles.hintError}>{detailsHint}</Text> : null}
              </View>

              <View style={styles.fieldGroup}>
                <View style={styles.optionalLabelRow}>
                  <Text style={[styles.label, { color: titleColor }]}>What do you sell?</Text>
                  <Text style={[styles.laterHelperText, { color: secondaryColor }]}>{assistantName} fills this if skipped</Text>
                </View>
                <TextInput
                  value={intake.productsOrServices}
                  onChangeText={(text) => updateIntake('productsOrServices', text)}
                  placeholder={smartDefaultsFor(industry).productsHint}
                  placeholderTextColor={isDark ? colors.textMuted : '#94A3B8'}
                  maxLength={1000}
                  style={[styles.singleInput, { backgroundColor: surface, borderColor, color: titleColor }]}
                />
              </View>

              <ChipGroup
                label="Typical price / ticket size"
                helper="Optional"
                options={PRICE_RANGE_OPTIONS}
                selected={intake.priceRange ? [intake.priceRange] : []}
                onToggle={(value) => updateIntake('priceRange', intake.priceRange === value ? null : value)}
                colors={chipColors}
              />
            </View>
          ) : null}

          {step === 2 ? (
            <View style={styles.section}>
              <Text style={[styles.title, { color: titleColor }]}>Region &amp; Contact</Text>

              <View style={styles.fieldGroup}>
                <Text style={[styles.label, { color: titleColor }]}>Country *</Text>
                <View style={styles.chipWrap}>
                  {COUNTRIES.map((item) => {
                    const selected = country === item.name;
                    return (
                      <TouchableOpacity
                        key={item.name}
                        onPress={() => {
                          lightTap();
                          hasLocalEditsRef.current = true;
                          setCountry(item.name);
                          setCurrencyCode(item.defaultCurrency);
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
                          {item.name}
                        </Text>
                      </TouchableOpacity>
                    );
                  })}
                </View>
              </View>

              <View style={styles.fieldGroup}>
                <Text style={[styles.label, { color: titleColor }]}>Currency *</Text>
                <View style={styles.chipWrap}>
                  {CURRENCIES.map((code) => {
                    const selected = currencyCode === code;
                    return (
                      <TouchableOpacity
                        key={code}
                        onPress={() => {
                          lightTap();
                          hasLocalEditsRef.current = true;
                          setCurrencyCode(code);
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
                          {code}
                        </Text>
                      </TouchableOpacity>
                    );
                  })}
                </View>
              </View>

              <View style={styles.fieldGroup}>
                <Text style={[styles.label, { color: titleColor }]}>City *</Text>
                <TextInput
                  value={city}
                  onChangeText={(text) => {
                    hasLocalEditsRef.current = true;
                    setCity(text);
                  }}
                  onBlur={() => markTouched('city')}
                  placeholder="e.g. Coimbatore"
                  placeholderTextColor={isDark ? colors.textMuted : '#94A3B8'}
                  style={[
                    styles.singleInput,
                    {
                      backgroundColor: surface,
                      borderColor: cityHint ? '#DC2626' : borderColor,
                      color: titleColor
                    }
                  ]}
                />
                {cityHint ? <Text style={styles.hintError}>{cityHint}</Text> : null}
              </View>

              <View style={styles.fieldGroup}>
                <Text style={[styles.label, { color: titleColor }]}>State *</Text>
                <TextInput
                  value={stateRegion}
                  onChangeText={(text) => {
                    hasLocalEditsRef.current = true;
                    setStateRegion(text);
                  }}
                  onBlur={() => markTouched('state')}
                  placeholder="e.g. Tamil Nadu"
                  placeholderTextColor={isDark ? colors.textMuted : '#94A3B8'}
                  style={[
                    styles.singleInput,
                    {
                      backgroundColor: surface,
                      borderColor: stateHint ? '#DC2626' : borderColor,
                      color: titleColor
                    }
                  ]}
                />
                {stateHint ? <Text style={styles.hintError}>{stateHint}</Text> : null}
              </View>

              <View style={styles.fieldGroup}>
                <View style={styles.optionalLabelRow}>
                  <Text style={[styles.label, { color: titleColor }]}>
                    Business Phone (Optional)
                  </Text>
                  <Text style={[styles.laterHelperText, { color: secondaryColor }]}>
                    You can add this later
                  </Text>
                </View>
                <TextInput
                  value={businessPhone}
                  onChangeText={(text) => {
                    hasLocalEditsRef.current = true;
                    setBusinessPhone(text);
                  }}
                  onBlur={() => markTouched('businessPhone')}
                  placeholder="e.g. +91 98765 43210"
                  placeholderTextColor={isDark ? colors.textMuted : '#94A3B8'}
                  keyboardType="phone-pad"
                  style={[
                    styles.singleInput,
                    {
                      backgroundColor: surface,
                      borderColor: phoneHint ? '#DC2626' : borderColor,
                      color: titleColor
                    }
                  ]}
                />
                {phoneHint ? <Text style={styles.hintError}>{phoneHint}</Text> : null}
              </View>

              <ChipGroup
                label="Who are your customers?"
                helper="Pre-selected for your industry"
                options={CUSTOMER_TYPE_OPTIONS}
                selected={intake.customerType ? [intake.customerType] : []}
                onToggle={(value) => updateIntake('customerType', value)}
                colors={chipColors}
              />

              <ChipGroup
                label="Where do you sell?"
                options={SERVICE_AREA_OPTIONS}
                selected={intake.serviceArea ? [intake.serviceArea] : []}
                onToggle={(value) => updateIntake('serviceArea', value)}
                colors={chipColors}
              />

              <ChipGroup
                label="Working hours"
                helper={`${assistantName} never messages customers outside these`}
                options={WORKING_HOURS_OPTIONS}
                selected={workingHoursKey(intake.workingHours) ? [workingHoursKey(intake.workingHours)!] : []}
                onToggle={(value) =>
                  updateIntake('workingHours', WORKING_HOURS_OPTIONS.find((o) => o.value === value)?.hours ?? null)
                }
                colors={chipColors}
              />
            </View>
          ) : null}

          {step === 3 ? (
            <View style={styles.section}>
              <Text style={[styles.title, { color: titleColor }]}>
                Billing &amp; AI Preferences
              </Text>

              <View style={styles.fieldGroup}>
                <Text style={[styles.label, { color: titleColor }]}>
                  Preferred AI Language *
                </Text>
                <View style={styles.langStack}>
                  {LANGUAGES.map((lang) => {
                    const selected = preferredLanguage === lang.code;
                    return (
                      <TouchableOpacity
                        key={lang.code}
                        onPress={() => {
                          lightTap();
                          hasLocalEditsRef.current = true;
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

              <ChipGroup
                label={`Main goal for ${assistantName}`}
                options={PRIMARY_GOAL_OPTIONS}
                selected={intake.primaryGoal ? [intake.primaryGoal] : []}
                onToggle={(value) => updateIntake('primaryGoal', value)}
                colors={chipColors}
              />

              <ChipGroup
                label="Languages your customers use"
                helper="Pick one or more"
                options={CUSTOMER_LANGUAGE_OPTIONS}
                selected={intake.customerLanguages}
                onToggle={toggleCustomerLanguage}
                colors={chipColors}
              />

              <ChipGroup
                label="Brand tone"
                options={BRAND_TONE_OPTIONS}
                selected={intake.brandTone ? [intake.brandTone] : []}
                onToggle={(value) => updateIntake('brandTone', value)}
                colors={chipColors}
              />

              <View style={styles.fieldGroup}>
                <View style={styles.optionalLabelRow}>
                  <Text style={[styles.label, { color: titleColor }]}>
                    UPI ID (Optional)
                  </Text>
                  <Text style={[styles.laterHelperText, { color: secondaryColor }]}>
                    You can add this later
                  </Text>
                </View>
                <View
                  style={[
                    styles.upiInputWrap,
                    {
                      backgroundColor: surface,
                      borderColor: upiHint ? '#DC2626' : borderColor
                    }
                  ]}
                >
                  <IndianRupee size={16} strokeWidth={2.2} color="#16A34A" />
                  <TextInput
                    value={upiId}
                    onChangeText={(text) => {
                      hasLocalEditsRef.current = true;
                      setUpiId(text);
                      if (submitError) setSubmitError(null);
                    }}
                    onBlur={() => markTouched('upiId')}
                    placeholder="e.g. srimurugan@okaxis"
                    placeholderTextColor={isDark ? colors.textMuted : '#94A3B8'}
                    autoCapitalize="none"
                    autoCorrect={false}
                    keyboardType="email-address"
                    style={[styles.upiInputField, { color: titleColor }]}
                  />
                </View>
                {upiHint ? <Text style={styles.hintError}>{upiHint}</Text> : null}
              </View>

              <View style={styles.fieldGroup}>
                <View style={styles.optionalLabelRow}>
                  <Text style={[styles.label, { color: titleColor }]}>Payment Link (Optional)</Text>
                  <Text style={[styles.laterHelperText, { color: secondaryColor }]}>Razorpay, PhonePe, etc.</Text>
                </View>
                <TextInput
                  value={intake.paymentLink}
                  onChangeText={(text) => updateIntake('paymentLink', text)}
                  placeholder="https://rzp.io/l/your-shop"
                  placeholderTextColor={isDark ? colors.textMuted : '#94A3B8'}
                  autoCapitalize="none"
                  autoCorrect={false}
                  keyboardType="url"
                  style={[
                    styles.singleInput,
                    { backgroundColor: surface, borderColor: paymentLinkHint ? '#DC2626' : borderColor, color: titleColor }
                  ]}
                />
                {paymentLinkHint ? <Text style={styles.hintError}>{paymentLinkHint}</Text> : null}
              </View>

              <View style={styles.fieldGroup}>
                <View style={styles.optionalLabelRow}>
                  <Text style={[styles.label, { color: titleColor }]}>
                    GSTIN / Tax ID (Optional)
                  </Text>
                  <Text style={[styles.laterHelperText, { color: secondaryColor }]}>
                    You can add this later
                  </Text>
                </View>
                <TextInput
                  value={taxId}
                  onChangeText={(text) => {
                    hasLocalEditsRef.current = true;
                    setTaxId(text.toUpperCase());
                  }}
                  placeholder="e.g. 22AAAAA0000A1Z5"
                  placeholderTextColor={isDark ? colors.textMuted : '#94A3B8'}
                  autoCapitalize="characters"
                  maxLength={32}
                  style={[
                    styles.singleInput,
                    { backgroundColor: surface, borderColor, color: titleColor }
                  ]}
                />
              </View>

              <View
                style={[
                  styles.bankCard,
                  { backgroundColor: surface, borderColor: bankHint ? '#DC2626' : borderColor }
                ]}
              >
                <View style={styles.optionalLabelRow}>
                  <Text style={[styles.label, { color: titleColor }]}>
                    Bank Details (Optional)
                  </Text>
                  <Text style={[styles.laterHelperText, { color: secondaryColor }]}>
                    You can add this later
                  </Text>
                </View>

                <TextInput
                  value={bankAccountHolder}
                  onChangeText={(text) => {
                    hasLocalEditsRef.current = true;
                    setBankAccountHolder(text);
                    if (submitError) setSubmitError(null);
                  }}
                  onBlur={() => markTouched('bank')}
                  placeholder="Account Holder Name"
                  placeholderTextColor={isDark ? colors.textMuted : '#94A3B8'}
                  style={[
                    styles.bankInput,
                    { backgroundColor: cardBg, borderColor, color: titleColor }
                  ]}
                />

                <TextInput
                  value={bankName}
                  onChangeText={(text) => {
                    hasLocalEditsRef.current = true;
                    setBankName(text);
                    if (submitError) setSubmitError(null);
                  }}
                  onBlur={() => markTouched('bank')}
                  placeholder="Bank Name (e.g. State Bank of India)"
                  placeholderTextColor={isDark ? colors.textMuted : '#94A3B8'}
                  style={[
                    styles.bankInput,
                    { backgroundColor: cardBg, borderColor, color: titleColor }
                  ]}
                />

                <View style={styles.bankSplitRow}>
                  <TextInput
                    value={bankAccountNumber}
                    onChangeText={(text) => {
                      hasLocalEditsRef.current = true;
                      setBankAccountNumber(text.replace(/[^0-9]/g, ''));
                      if (submitError) setSubmitError(null);
                    }}
                    onBlur={() => markTouched('bank')}
                    placeholder="Account Number"
                    placeholderTextColor={isDark ? colors.textMuted : '#94A3B8'}
                    keyboardType="number-pad"
                    maxLength={20}
                    style={[
                      styles.bankInput,
                      styles.bankSplitAccount,
                      { backgroundColor: cardBg, borderColor, color: titleColor }
                    ]}
                  />
                  <TextInput
                    value={bankIfscCode}
                    onChangeText={(text) => {
                      hasLocalEditsRef.current = true;
                      setBankIfscCode(text.toUpperCase());
                      if (submitError) setSubmitError(null);
                    }}
                    onBlur={() => markTouched('bank')}
                    placeholder="IFSC Code"
                    placeholderTextColor={isDark ? colors.textMuted : '#94A3B8'}
                    autoCapitalize="characters"
                    autoCorrect={false}
                    maxLength={11}
                    style={[
                      styles.bankInput,
                      styles.bankSplitIfsc,
                      { backgroundColor: cardBg, borderColor, color: titleColor }
                    ]}
                  />
                </View>
                {bankHint ? <Text style={styles.hintError}>{bankHint}</Text> : null}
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
                    What {assistantName} will do for {trimmedBusinessName || 'your business'}:
                  </Text>
                </View>
                {[
                  'Greet every new lead on WhatsApp instantly, then follow up at +2h, +24h, +3 days and +7 days',
                  'Sort leads into HOT / WARM / COLD and answer FAQs and objections for you',
                  `Follow up on overdue bills with ${trimmedPaymentLink || trimmedUpi ? 'your payment link' : 'Direct UPI payment links'}`,
                  `Draft GST voice invoices in ${currencyCode} when you speak`,
                  'Send you a business briefing every day at 9:00 AM IST'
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

          {submitError ? <Text style={styles.errorText}>{submitError}</Text> : null}
        </ScrollView>

        <View
          style={[
            styles.bottomBar,
            {
              paddingBottom: keyboardVisible ? 10 : Math.max(insets.bottom, 16) + 6,
              borderTopColor: borderColor
            }
          ]}
        >
          {step === 1 && !onboardingMutation.isPending ? (
            <TouchableOpacity
              activeOpacity={0.86}
              onPress={() => void toggleVoiceInput()}
              style={[
                styles.bottomMicBtn,
                listening
                  ? styles.bottomMicBtnActive
                  : {
                      backgroundColor: isDark ? '#1E3A8A' : '#EFF6FF',
                      borderColor: '#93C5FD'
                    }
              ]}
              accessibilityRole="button"
              accessibilityLabel={listening ? 'Stop voice input' : 'Start voice input'}
            >
              <Animated.View style={{ transform: [{ scale: pulseAnim }] }}>
                {listening ? (
                  <Square size={18} strokeWidth={2} color="#FFFFFF" fill="#FFFFFF" />
                ) : (
                  <Mic
                    size={20}
                    strokeWidth={2.2}
                    color={isDark ? '#DBEAFE' : '#0052CC'}
                  />
                )}
              </Animated.View>
              <Text
                style={[
                  styles.bottomMicBtnText,
                  {
                    color: listening
                      ? '#FFFFFF'
                      : isDark
                        ? '#DBEAFE'
                        : '#0052CC'
                  }
                ]}
              >
                {listening ? 'Stop Listening' : 'Tap to Speak'}
              </Text>
            </TouchableOpacity>
          ) : null}

          {onboardingMutation.isPending ? (
            <View style={styles.loadingBanner}>
              <ActivityIndicator size="small" color="#FFFFFF" />
              <Text style={styles.ctaButtonText}>
                Setting up {assistantName} for your business...
              </Text>
            </View>
          ) : (
            <TouchableOpacity
              disabled={!isCurrentStepValid || onboardingMutation.isPending}
              activeOpacity={isCurrentStepValid ? 0.88 : 1}
              onPress={handleNext}
              style={[
                styles.ctaButton,
                {
                  backgroundColor: isCurrentStepValid ? '#0052CC' : disabledBg
                }
              ]}
              accessibilityRole="button"
              accessibilityState={{ disabled: !isCurrentStepValid }}
            >
              <Text
                style={[
                  styles.ctaButtonText,
                  { color: isCurrentStepValid ? '#FFFFFF' : disabledText }
                ]}
              >
                {step < 3 ? 'Continue' : `Launch ${assistantName}`}
              </Text>
              <ArrowRight
                size={17}
                strokeWidth={2.2}
                color={isCurrentStepValid ? '#FFFFFF' : disabledText}
              />
            </TouchableOpacity>
          )}
        </View>
      </KeyboardAvoidingView>
    </SafeAreaView>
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
    fontSize: rf(15.5),
    fontWeight: '700'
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
  headerRightGroup: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8
  },
  syncLabel: {
    fontSize: rf(12),
    fontWeight: '600'
  },
  stepDot: {
    width: 6,
    height: 6,
    borderRadius: 3,
    backgroundColor: '#0052CC'
  },
  stepPillText: {
    fontSize: rf(12),
    fontWeight: '700',
    color: '#0052CC'
  },
  progressSection: {
    paddingHorizontal: 18,
    paddingBottom: 10,
    gap: 5
  },
  progressTrack: {
    height: 6,
    width: '100%',
    borderRadius: 999,
    overflow: 'hidden'
  },
  progressFill: {
    height: '100%',
    borderRadius: 999,
    backgroundColor: '#0052CC'
  },
  progressCaption: {
    fontSize: rf(12),
    fontWeight: '600'
  },
  optionalLabelRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    flexWrap: 'wrap',
    gap: 6
  },
  laterHelperText: {
    fontSize: rf(12),
    fontWeight: '500'
  },
  scrollContent: {
    paddingHorizontal: 20,
    paddingTop: 8,
    paddingBottom: 20
  },
  section: {
    gap: 14
  },
  title: {
    fontSize: rf(20.5),
    fontWeight: '700',
    lineHeight: rf(27)
  },
  fieldGroup: {
    gap: 6
  },
  label: {
    fontSize: rf(13.5),
    fontWeight: '600'
  },
  hintError: {
    fontSize: rf(12),
    color: '#DC2626',
    marginTop: 2
  },
  singleInput: {
    height: 48,
    borderRadius: 14,
    borderWidth: 1.2,
    paddingHorizontal: 14,
    fontSize: rf(15)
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
    fontSize: rf(13),
    fontWeight: '600'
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
    paddingVertical: 5
  },
  speechLangText: {
    fontSize: rf(12),
    fontWeight: '600'
  },
  textAreaWrap: {
    borderRadius: 16,
    paddingHorizontal: 14,
    paddingVertical: 12,
    minHeight: 132,
    justifyContent: 'space-between',
    gap: 10
  },
  textAreaInput: {
    fontSize: rf(15),
    lineHeight: rf(22),
    minHeight: 96,
    padding: 0
  },
  waveStrip: {
    flexDirection: 'row',
    alignItems: 'center',
    borderRadius: 12,
    paddingHorizontal: 12,
    paddingVertical: 9,
    gap: 12,
    borderWidth: 1
  },
  waveBarsGroup: {
    flexDirection: 'row',
    alignItems: 'center',
    height: 26,
    gap: 3
  },
  waveBar: {
    width: 3,
    height: 24,
    borderRadius: 2
  },
  waveStatusText: {
    flex: 1,
    fontSize: rf(12.5),
    fontWeight: '600'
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
    fontSize: rf(15),
    fontWeight: '700'
  },
  langSub: {
    fontSize: rf(12.5),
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
    fontSize: rf(15),
    paddingVertical: 0
  },
  bankCard: {
    borderRadius: 16,
    borderWidth: 1,
    padding: 14,
    gap: 10
  },
  bankInput: {
    height: 46,
    borderRadius: 12,
    borderWidth: 1,
    paddingHorizontal: 12,
    fontSize: rf(14.5)
  },
  bankSplitRow: {
    flexDirection: 'row',
    gap: 8
  },
  bankSplitAccount: {
    flex: 1.3
  },
  bankSplitIfsc: {
    flex: 1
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
    fontSize: rf(13.5),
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
    fontSize: rf(13),
    fontWeight: '500'
  },
  errorText: {
    fontSize: rf(13),
    color: '#DC2626',
    marginTop: 12
  },
  bottomBar: {
    paddingHorizontal: 20,
    paddingTop: 12,
    borderTopWidth: StyleSheet.hairlineWidth,
    gap: 10
  },
  bottomMicBtn: {
    width: '100%',
    height: 52,
    borderRadius: 26,
    borderWidth: 1.4,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 10
  },
  bottomMicBtnActive: {
    backgroundColor: '#DC2626',
    borderColor: '#DC2626'
  },
  bottomMicBtnText: {
    fontSize: rf(15.5),
    fontWeight: '700'
  },
  ctaButton: {
    width: '100%',
    height: 52,
    borderRadius: 26,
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
    fontSize: rf(15.5),
    fontWeight: '700'
  }
});
