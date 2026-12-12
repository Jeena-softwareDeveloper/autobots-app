import * as DocumentPicker from 'expo-document-picker';
import { EncodingType, readAsStringAsync } from 'expo-file-system/legacy';
import * as ImagePicker from 'expo-image-picker';
import {
  BarChart3,
  FileText,
  Flame,
  LayoutGrid,
  Megaphone,
  Mic,
  Phone,
  Plus,
  Rocket,
  Send,
  Sparkles,
  Square,
  X
} from 'lucide-react-native';
import React, { useCallback, useEffect, useRef, useState } from 'react';
import {
  ActivityIndicator,
  Image,
  Keyboard,
  Platform,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import Svg, { Defs, LinearGradient, Rect, Stop } from 'react-native-svg';
import {
  cancelRecording,
  startRecording,
  stopRecording,
  type RecordedAudioResult
} from '../../native/audioRecorder';
import { errorPulse, lightTap, successPulse } from '../../native/haptics';
import { getSpeechRecognitionModule } from '../../native/speechRecognizer';
import { useDialog } from '../../hooks/useDialog';
import { useAssistantName } from '../../store/assistantNameStore';
import { useToastStore } from '../../store/toastStore';
import { useResponsiveScale } from '../../theme/responsive';
import { DESIGN_TOKENS } from '../../theme/tokens';
import { FONT_FAMILY } from '../../theme/typography';
import { useAppTheme } from '../../theme/useAppTheme';
import type { JeenuChatAttachment } from '../../types/jeenu.types';
import { openDeviceSettings } from '../../utils/permissions';
import {
  AttachmentSheet,
  type AttachmentSheetAction
} from '../ui/AttachmentSheet';

const MAX_CHAT_ATTACHMENTS = 3;

export interface ComposerQuickAction {
  key: string;
  label: string;
  variant?: 'primary' | 'default';
  iconKind?: 'spark' | 'skills' | 'ads' | 'dot' | 'rocket' | 'flame' | 'phone' | 'chart';
  dotColor?: string;
  accentColor?: string;
  badgeCount?: number;
  onPress: () => void;
}

export interface PendingChatAttachment extends JeenuChatAttachment {
  id: string;
  previewUri?: string;
}

export interface ChatComposerProps {
  onSendText: (text: string, attachments?: JeenuChatAttachment[]) => void;
  onVoiceAudioReady: (audio: RecordedAudioResult) => void;
  onPressAttach?: () => void;
  quickActions?: ComposerQuickAction[];
  /** When true, chips start hidden; a sparkle toggle in the input bar reveals them. */
  quickActionsAutoHide?: boolean;
  triggerVoiceNonce?: number;
  busy?: boolean;
  placeholder?: string;
  /** Empty home landing mode (keeps prop for callers; chrome follows app theme). */
  landing?: boolean;
}

function QuickActionIcon({
  chip,
  color
}: {
  chip: ComposerQuickAction;
  color: string;
}): React.JSX.Element | null {
  if (chip.iconKind === 'spark') return <Sparkles size={14} strokeWidth={2.1} color={color} />;
  if (chip.iconKind === 'skills') return <LayoutGrid size={14} strokeWidth={2.1} color={color} />;
  if (chip.iconKind === 'ads') return <Megaphone size={14} strokeWidth={2.1} color={color} />;
  if (chip.iconKind === 'rocket') return <Rocket size={14} strokeWidth={2.1} color={color} />;
  if (chip.iconKind === 'flame') return <Flame size={14} strokeWidth={2.1} color={color} />;
  if (chip.iconKind === 'phone') return <Phone size={14} strokeWidth={2.1} color={color} />;
  if (chip.iconKind === 'chart') return <BarChart3 size={14} strokeWidth={2.1} color={color} />;
  if (chip.dotColor) {
    return <View style={[styles.chipDot, { backgroundColor: chip.dotColor }]} />;
  }
  return null;
}

export function ChatComposer({
  onSendText,
  onVoiceAudioReady,
  onPressAttach,
  quickActions,
  quickActionsAutoHide = false,
  triggerVoiceNonce = 0,
  busy = false,
  placeholder = 'Ask anything',
  landing: _landing = false
}: ChatComposerProps): React.JSX.Element {
  const insets = useSafeAreaInsets();
  const { colors, isDark } = useAppTheme();
  const { rf } = useResponsiveScale();
  const showToast = useToastStore((s) => s.showToast);
  const dialog = useDialog();
  const assistantName = useAssistantName();

  const [text, setText] = useState('');
  const [interimText, setInterimText] = useState('');
  const [listening, setListening] = useState(false);
  const [recordingFallback, setRecordingFallback] = useState(false);
  const [keyboardVisible, setKeyboardVisible] = useState(false);
  const [pendingAttachments, setPendingAttachments] = useState<PendingChatAttachment[]>([]);
  const [attaching, setAttaching] = useState(false);
  const [attachSheetOpen, setAttachSheetOpen] = useState(false);
  const [chipsOpen, setChipsOpen] = useState(!quickActionsAutoHide);

  useEffect(() => {
    setChipsOpen(!quickActionsAutoHide);
  }, [quickActionsAutoHide]);

  const committedRef = useRef('');
  const interimRef = useRef('');
  const lastTriggerRef = useRef(0);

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
            dialog.show({
              title: 'Microphone Permission Needed',
              message:
                'Enable microphone access in Settings to speak bills or commands.',
              variant: 'warning',
              confirmLabel: 'Open Settings',
              cancelLabel: 'Cancel',
              onConfirm: () => {
                void openDeviceSettings();
              }
            });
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
        dialog.show({
          title: 'Microphone Permission Needed',
          message:
            'Enable microphone access in Settings to speak bills or commands.',
          variant: 'warning',
          confirmLabel: 'Open Settings',
          cancelLabel: 'Cancel',
          onConfirm: () => {
            void openDeviceSettings();
          }
        });
      } else {
        showToast({ type: 'error', message });
      }
    }
  }, [
    busy,
    dialog,
    listening,
    onVoiceAudioReady,
    recordingFallback,
    showToast,
    stopLiveVoice,
    text
  ]);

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
  const hasAttachments = pendingAttachments.length > 0;
  const canSend = (hasText || hasAttachments) && !busy && !attaching;
  // Mic and send are mutually exclusive: voice when empty, send when content is ready.
  const showSend = canSend && !recordingFallback;
  const showMic = !showSend;

  const addPendingAttachment = useCallback(
    async (params: {
      uri: string;
      mimeType: string;
      name?: string | null;
    }): Promise<void> => {
      if (pendingAttachments.length >= MAX_CHAT_ATTACHMENTS) {
        showToast({
          type: 'info',
          message: `You can attach up to ${MAX_CHAT_ATTACHMENTS} files per message`
        });
        return;
      }

      setAttaching(true);
      try {
        const base64 = await readAsStringAsync(params.uri, {
          encoding: EncodingType.Base64
        });
        if (!base64?.trim()) {
          throw new Error('Could not read file bytes for upload');
        }
        const nameHint = params.name?.trim() || '';
        let mimeType = (params.mimeType || '').trim().toLowerCase();
        if (mimeType === 'image/jpg') mimeType = 'image/jpeg';
        // Android often reports PDFs as application/octet-stream — infer from name/picker.
        if (
          !mimeType ||
          mimeType === 'application/octet-stream' ||
          mimeType === 'binary/octet-stream'
        ) {
          const lower = nameHint.toLowerCase();
          if (lower.endsWith('.pdf')) mimeType = 'application/pdf';
          else if (lower.endsWith('.png')) mimeType = 'image/png';
          else if (lower.endsWith('.jpg') || lower.endsWith('.jpeg')) mimeType = 'image/jpeg';
          else if (lower.endsWith('.webp')) mimeType = 'image/webp';
          else mimeType = 'application/octet-stream';
        }
        const name =
          nameHint ||
          (mimeType.startsWith('image/')
            ? `photo-${Date.now()}.jpg`
            : mimeType === 'application/pdf'
              ? `document-${Date.now()}.pdf`
              : `file-${Date.now()}`);
        if (!mimeType.startsWith('image/') && mimeType !== 'application/pdf') {
          throw new Error('Only photos and PDF documents can be attached in chat');
        }
        const next: PendingChatAttachment = {
          id: `att-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
          data: base64,
          mimeType,
          name,
          previewUri: mimeType.startsWith('image/') ? params.uri : undefined
        };
        setPendingAttachments((prev) => [...prev, next].slice(0, MAX_CHAT_ATTACHMENTS));
        successPulse();
      } catch (error) {
        errorPulse();
        showToast({
          type: 'error',
          message:
            error instanceof Error ? error.message : 'Unable to attach that file'
        });
      } finally {
        setAttaching(false);
      }
    },
    [pendingAttachments.length, showToast]
  );

  const handlePickCamera = useCallback(async (): Promise<void> => {
    if (busy || attaching) {
      return;
    }
    const perm = await ImagePicker.requestCameraPermissionsAsync();
    if (!perm.granted) {
      if (!perm.canAskAgain) {
        dialog.show({
          title: 'Camera Permission Needed',
          message: 'Enable camera access in Settings to take photos for chat.',
          variant: 'warning',
          confirmLabel: 'Open Settings',
          cancelLabel: 'Cancel',
          onConfirm: () => {
            void openDeviceSettings();
          }
        });
      } else {
        showToast({
          type: 'error',
          message: 'Allow Camera access to attach product photos or invoices.'
        });
      }
      return;
    }
    const result = await ImagePicker.launchCameraAsync({
      mediaTypes: ['images'],
      allowsEditing: false,
      quality: 0.82
    });
    if (result.canceled || !result.assets?.[0]) {
      return;
    }
    const asset = result.assets[0];
    await addPendingAttachment({
      uri: asset.uri,
      mimeType: asset.mimeType || 'image/jpeg',
      name: asset.fileName
    });
  }, [addPendingAttachment, attaching, busy, dialog, showToast]);

  const handlePickImage = useCallback(async (): Promise<void> => {
    if (busy || attaching) {
      return;
    }
    const perm = await ImagePicker.requestMediaLibraryPermissionsAsync();
    if (!perm.granted) {
      if (!perm.canAskAgain) {
        dialog.show({
          title: 'Photos Permission Needed',
          message: 'Enable photo library access in Settings to attach images.',
          variant: 'warning',
          confirmLabel: 'Open Settings',
          cancelLabel: 'Cancel',
          onConfirm: () => {
            void openDeviceSettings();
          }
        });
      } else {
        showToast({
          type: 'error',
          message: 'Allow Photos access to attach product photos or invoices.'
        });
      }
      return;
    }
    const result = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ['images'],
      allowsEditing: false,
      quality: 0.82,
      base64: false
    });
    if (result.canceled || !result.assets?.[0]) {
      return;
    }
    const asset = result.assets[0];
    await addPendingAttachment({
      uri: asset.uri,
      mimeType: asset.mimeType || 'image/jpeg',
      name: asset.fileName
    });
  }, [addPendingAttachment, attaching, busy, dialog, showToast]);

  const handlePickPdf = useCallback(async (): Promise<void> => {
    if (busy || attaching) {
      return;
    }
    const result = await DocumentPicker.getDocumentAsync({
      type: ['application/pdf'],
      copyToCacheDirectory: true,
      multiple: false
    });
    if (result.canceled || !result.assets?.[0]) {
      return;
    }
    const asset = result.assets[0];
    const name = asset.name || `document-${Date.now()}.pdf`;
    const mime =
      asset.mimeType && asset.mimeType !== 'application/octet-stream'
        ? asset.mimeType
        : 'application/pdf';
    await addPendingAttachment({
      uri: asset.uri,
      mimeType: mime,
      name
    });
  }, [addPendingAttachment, attaching, busy]);

  const handleOpenAttachMenu = useCallback((): void => {
    if (busy || attaching) {
      return;
    }
    lightTap();
    setAttachSheetOpen(true);
  }, [attaching, busy]);

  const handleAttachmentSelect = useCallback(
    (action: AttachmentSheetAction): void => {
      if (action === 'camera') {
        void handlePickCamera();
        return;
      }
      if (action === 'gallery') {
        void handlePickImage();
        return;
      }
      if (action === 'pdf') {
        void handlePickPdf();
        return;
      }
      onPressAttach?.();
    },
    [handlePickCamera, handlePickImage, handlePickPdf, onPressAttach]
  );

  const handleSend = (): void => {
    if (!canSend) {
      return;
    }
    if (listening && !recordingFallback) {
      stopLiveVoice();
    }
    lightTap();
    const attachmentsPayload: JeenuChatAttachment[] = pendingAttachments
      .map(({ data, mimeType, name, url }) => ({
        ...(data ? { data } : {}),
        ...(url ? { url } : {}),
        mimeType,
        ...(name ? { name } : {})
      }))
      .filter((item) => Boolean(item.data?.trim() || item.url?.trim()));
    if (pendingAttachments.length > 0 && attachmentsPayload.length === 0) {
      showToast({
        type: 'error',
        message: 'Attachment data was empty. Please re-attach the file and try again.'
      });
      return;
    }
    committedRef.current = '';
    interimRef.current = '';
    setInterimText('');
    setText('');
    setPendingAttachments([]);
    onSendText(
      trimmedText,
      attachmentsPayload.length > 0 ? attachmentsPayload : undefined
    );
  };

  const secondaryPillBg = isDark ? '#27272A' : DESIGN_TOKENS.canvas;
  const composerBg = colors.surface;
  const composerBorder = listening ? DESIGN_TOKENS.statusActiveDot : colors.border;
  const outerBg = colors.canvas;
  const iconFg = colors.textPrimary;
  const sendFg = '#FFFFFF';
  const hasQuickActions = Boolean(quickActions && quickActions.length > 0);
  const showQuickChips = hasQuickActions && !listening && chipsOpen;
  const showChipsToggle = hasQuickActions && quickActionsAutoHide && !listening;

  return (
    <View
      style={[
        styles.outerWrap,
        {
          backgroundColor: outerBg,
          paddingBottom: keyboardVisible ? 6 : Math.max(insets.bottom, 8)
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
              ? 'Recording audio â€” tap stop when done'
              : 'Listening â€” speak naturally in English or Tamil'}
          </Text>
        </View>
      ) : null}

      {pendingAttachments.length > 0 ? (
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          overScrollMode="never"
          keyboardShouldPersistTaps="handled"
          contentContainerStyle={styles.attachmentChipsRow}
        >
          {pendingAttachments.map((attachment) => {
            const isImage = attachment.mimeType.startsWith('image/');
            return (
              <View
                key={attachment.id}
                style={[
                  styles.attachmentChip,
                  {
                    backgroundColor: colors.surface,
                    borderColor: colors.border
                  }
                ]}
              >
                {isImage && attachment.previewUri ? (
                  <Image
                    source={{ uri: attachment.previewUri }}
                    style={styles.attachmentThumb}
                  />
                ) : (
                  <View
                    style={[
                      styles.attachmentFileBadge,
                      { backgroundColor: isDark ? '#172554' : '#EFF6FF' }
                    ]}
                  >
                    <FileText
                      size={14}
                      strokeWidth={2}
                      color={isDark ? '#93C5FD' : DESIGN_TOKENS.primary}
                    />
                  </View>
                )}
                <Text
                  numberOfLines={1}
                  style={[
                    styles.attachmentChipText,
                    { fontSize: rf(12), color: colors.textPrimary }
                  ]}
                >
                  {attachment.name ?? (isImage ? 'Photo' : 'PDF')}
                </Text>
                <TouchableOpacity
                  activeOpacity={0.75}
                  onPress={() => {
                    lightTap();
                    setPendingAttachments((prev) =>
                      prev.filter((item) => item.id !== attachment.id)
                    );
                  }}
                  hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
                  accessibilityRole="button"
                  accessibilityLabel={`Remove ${attachment.name ?? 'attachment'}`}
                >
                  <X size={14} strokeWidth={2.2} color={colors.textMuted} />
                </TouchableOpacity>
              </View>
            );
          })}
        </ScrollView>
      ) : null}

      {showQuickChips ? (
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          overScrollMode="never"
          keyboardShouldPersistTaps="handled"
          contentContainerStyle={[
            styles.quickChipsRow,
            quickActionsAutoHide ? styles.quickChipsRowCompact : null
          ]}
        >
          {quickActions!.map((chip) => {
            const isPrimary = chip.variant === 'primary';
            const accent =
              chip.accentColor ??
              (isPrimary ? '#818CF8' : chip.dotColor ?? DESIGN_TOKENS.primary);
            const chipBg = isPrimary
              ? isDark
                ? '#172554'
                : DESIGN_TOKENS.softIndigo
              : colors.surface;
            const chipBorder = isPrimary
              ? isDark
                ? '#1D4ED8'
                : '#BFDBFE'
              : colors.border;
            const labelColor = isPrimary
              ? isDark
                ? '#93C5FD'
                : DESIGN_TOKENS.primary
              : colors.textPrimary;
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
                  quickActionsAutoHide ? styles.quickChipCompact : null,
                  {
                    backgroundColor: chipBg,
                    borderColor: chipBorder,
                    opacity: busy ? 0.55 : 1
                  }
                ]}
                accessibilityRole="button"
                accessibilityLabel={chip.label}
              >
                <QuickActionIcon chip={chip} color={accent} />
                <Text
                  numberOfLines={1}
                  style={[
                    styles.quickChipText,
                    {
                      fontSize: rf(quickActionsAutoHide ? 12.5 : 13),
                      color: labelColor
                    }
                  ]}
                >
                  {chip.label}
                </Text>
                {typeof chip.badgeCount === 'number' && chip.badgeCount > 0 ? (
                  <View style={[styles.chipBadge, { backgroundColor: accent }]}>
                    <Text style={styles.chipBadgeText}>
                      {chip.badgeCount > 9 ? '9+' : String(chip.badgeCount)}
                    </Text>
                  </View>
                ) : null}
              </TouchableOpacity>
            );
          })}
        </ScrollView>
      ) : null}

      <View
        style={[
          styles.composerBox,
          {
            backgroundColor: composerBg,
            borderColor: composerBorder
          }
        ]}
      >
        <TouchableOpacity
          activeOpacity={0.78}
          onPress={handleOpenAttachMenu}
          disabled={busy || attaching}
          style={[
            styles.circleActionBtn,
            {
              backgroundColor: secondaryPillBg,
              opacity: busy || attaching ? 0.55 : 1
            }
          ]}
          accessibilityRole="button"
          accessibilityLabel="Attach photo or PDF"
        >
          {attaching ? (
            <ActivityIndicator size="small" color={iconFg} />
          ) : (
            <Plus size={18} strokeWidth={2.2} color={iconFg} />
          )}
        </TouchableOpacity>

        {showChipsToggle ? (
          <TouchableOpacity
            activeOpacity={0.78}
            onPress={() => {
              lightTap();
              setChipsOpen((prev) => !prev);
            }}
            disabled={busy}
            style={[
              styles.circleActionBtn,
              {
                backgroundColor: chipsOpen
                  ? isDark
                    ? '#172554'
                    : DESIGN_TOKENS.softIndigo
                  : secondaryPillBg,
                opacity: busy ? 0.55 : 1
              }
            ]}
            accessibilityRole="button"
            accessibilityLabel={chipsOpen ? 'Hide quick actions' : 'Show quick actions'}
            accessibilityState={{ selected: chipsOpen }}
          >
            <Sparkles
              size={16}
              strokeWidth={2.2}
              color={chipsOpen ? (isDark ? '#93C5FD' : DESIGN_TOKENS.primary) : iconFg}
            />
          </TouchableOpacity>
        ) : null}

        <View style={styles.inputWrap}>
          {displayedText.length === 0 ? (
            <Text
              pointerEvents="none"
              numberOfLines={1}
              ellipsizeMode="tail"
              style={[
                styles.fakePlaceholder,
                {
                  fontSize: rf(15.5),
                  lineHeight: rf(20),
                  color: colors.textMuted
                }
              ]}
            >
              {placeholder}
            </Text>
          ) : null}
          <TextInput
            value={displayedText}
            onChangeText={(next) => {
              committedRef.current = next;
              interimRef.current = '';
              setInterimText('');
              setText(next);
            }}
            placeholder=""
            multiline
            maxLength={800}
            editable={!busy}
            style={[
              styles.input,
              displayedText.length === 0 ? styles.inputEmpty : null,
              {
                fontSize: rf(15.5),
                lineHeight: rf(20),
                color: colors.textPrimary
              }
            ]}
            returnKeyType="send"
            blurOnSubmit
            onSubmitEditing={handleSend}
          />
        </View>

        <View style={styles.controlsRight}>
          {showMic ? (
            <TouchableOpacity
              activeOpacity={0.78}
              onPress={() => void handleToggleMic()}
              disabled={busy}
              style={[
                styles.circleActionBtn,
                {
                  backgroundColor: listening
                    ? DESIGN_TOKENS.statusActiveBg
                    : secondaryPillBg,
                  opacity: busy ? 0.55 : 1
                }
              ]}
              accessibilityRole="button"
              accessibilityLabel={listening ? 'Stop voice input' : 'Start voice input'}
            >
              {listening && recordingFallback ? (
                <Square
                  size={14}
                  strokeWidth={2.4}
                  color={DESIGN_TOKENS.statusActiveText}
                  fill={DESIGN_TOKENS.statusActiveText}
                />
              ) : (
                <Mic
                  size={17}
                  strokeWidth={2.2}
                  color={listening ? DESIGN_TOKENS.statusActiveText : iconFg}
                />
              )}
            </TouchableOpacity>
          ) : null}

          {showSend ? (
            <TouchableOpacity
              activeOpacity={0.82}
              onPress={handleSend}
              disabled={!canSend}
              style={styles.sendBtn}
              accessibilityRole="button"
              accessibilityLabel="Send message"
            >
              <View style={StyleSheet.absoluteFill} pointerEvents="none">
                <Svg width={36} height={36}>
                  <Defs>
                    <LinearGradient id="sendGrad" x1="0" y1="0" x2="1" y2="1">
                      <Stop offset="0" stopColor="#6366F1" />
                      <Stop offset="1" stopColor="#2563EB" />
                    </LinearGradient>
                  </Defs>
                  <Rect x="0" y="0" width="36" height="36" rx="18" fill="url(#sendGrad)" />
                </Svg>
              </View>
              {busy ? (
                <ActivityIndicator size="small" color={sendFg} />
              ) : (
                <Send size={16} strokeWidth={2.4} color={sendFg} />
              )}
            </TouchableOpacity>
          ) : null}
        </View>
      </View>

      <AttachmentSheet
        visible={attachSheetOpen}
        assistantName={assistantName}
        showMoreOptions={Boolean(onPressAttach)}
        onClose={() => setAttachSheetOpen(false)}
        onSelect={handleAttachmentSelect}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  outerWrap: {
    paddingTop: 4,
    gap: 8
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
  attachmentChipsRow: {
    paddingHorizontal: 14,
    gap: 8,
    alignItems: 'center'
  },
  attachmentChip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    maxWidth: 180,
    borderRadius: 14,
    borderWidth: 1,
    paddingVertical: 6,
    paddingLeft: 6,
    paddingRight: 10
  },
  attachmentThumb: {
    width: 28,
    height: 28,
    borderRadius: 8
  },
  attachmentFileBadge: {
    width: 28,
    height: 28,
    borderRadius: 8,
    alignItems: 'center',
    justifyContent: 'center'
  },
  attachmentChipText: {
    flexShrink: 1,
    fontFamily: FONT_FAMILY.medium
  },
  quickChipsRow: {
    paddingHorizontal: 14,
    gap: 8,
    alignItems: 'center'
  },
  quickChipsRowCompact: {
    marginBottom: 6,
    gap: 6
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
  quickChipCompact: {
    minHeight: 32,
    height: 32,
    paddingHorizontal: 12,
    paddingVertical: 0
  },
  chipDot: {
    width: 7,
    height: 7,
    borderRadius: 3.5
  },
  quickChipText: {
    fontFamily: FONT_FAMILY.semibold
  },
  chipBadge: {
    minWidth: 16,
    height: 16,
    borderRadius: 8,
    paddingHorizontal: 4,
    alignItems: 'center',
    justifyContent: 'center',
    marginLeft: 2
  },
  chipBadgeText: {
    color: '#FFFFFF',
    fontSize: 9.5,
    lineHeight: 11,
    fontFamily: FONT_FAMILY.bold
  },
  composerBox: {
    marginHorizontal: 12,
    borderRadius: 26,
    borderWidth: 1,
    paddingHorizontal: 8,
    paddingVertical: 6,
    flexDirection: 'row',
    alignItems: 'flex-end',
    gap: 6
  },
  inputWrap: {
    flex: 1,
    justifyContent: 'center',
    minHeight: 36,
    maxHeight: 110
  },
  fakePlaceholder: {
    position: 'absolute',
    left: 6,
    right: 6,
    fontFamily: FONT_FAMILY.regular,
    zIndex: 1
  },
  input: {
    width: '100%',
    minHeight: 36,
    maxHeight: 110,
    paddingHorizontal: 6,
    paddingTop: Platform.OS === 'ios' ? 8 : 7,
    paddingBottom: Platform.OS === 'ios' ? 8 : 7,
    textAlignVertical: 'center',
    fontFamily: FONT_FAMILY.regular
  },
  inputEmpty: {
    height: 36,
    maxHeight: 36
  },
  controlsRight: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6
  },
  circleActionBtn: {
    width: 36,
    height: 36,
    borderRadius: 18,
    alignItems: 'center',
    justifyContent: 'center'
  },
  sendBtn: {
    width: 36,
    height: 36,
    borderRadius: 18,
    alignItems: 'center',
    justifyContent: 'center',
    overflow: 'hidden'
  }
});
