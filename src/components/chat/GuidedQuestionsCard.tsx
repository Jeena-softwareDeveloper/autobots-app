import * as DocumentPicker from 'expo-document-picker';
import * as ImagePicker from 'expo-image-picker';
import {
  Calendar,
  CheckCircle2,
  ClipboardList,
  FileText,
  Film,
  Image as ImageIcon,
  Sparkles,
  UploadCloud
} from 'lucide-react-native';
import React, { useEffect, useState } from 'react';
import {
  ActivityIndicator,
  Image,
  Pressable,
  StyleSheet,
  Text,
  TouchableOpacity,
  View
} from 'react-native';
import { errorPulse, lightTap, successPulse } from '../../native/haptics';
import { tenantService } from '../../services/tenantService';
import { useToastStore } from '../../store/toastStore';
import { useResponsiveScale } from '../../theme/responsive';
import { CARD_ELEVATION, DESIGN_TOKENS } from '../../theme/tokens';
import { FONT_FAMILY } from '../../theme/typography';
import { useAppTheme } from '../../theme/useAppTheme';
import type { GuidedQuestionItem } from '../../types/jeenu.types';
import { Button } from '../ui/Button';
import { Input } from '../ui/Input';
import { ModalSheet } from '../ui/ModalSheet';

export interface GuidedQuestionsCardProps {
  workflowKey: string;
  title: string;
  subtitle?: string;
  submitLabel?: string;
  questions: GuidedQuestionItem[];
  autoOpen?: boolean;
  initiallySubmitted?: boolean;
  openNonce?: number;
  onSubmitAnswers?: (formattedPrompt: string) => void;
}

interface SelectedMediaState {
  uri: string;
  mediaType: 'IMAGE' | 'VIDEO' | 'DOCUMENT';
  fileId: string;
  url: string;
  mimeType: string;
  fileName: string;
}

const DEFAULT_DATE_OPTIONS = [
  { label: 'Today (Immediate)', value: 'Today' },
  { label: 'Tomorrow', value: 'Tomorrow' },
  { label: '+2 Days', value: '+2 days' },
  { label: '+7 Days', value: '+7 days' }
];

function parseMultiList(raw: string): string[] {
  return raw
    .split(',')
    .map((s) => s.trim())
    .filter(Boolean);
}

export function GuidedQuestionsCard({
  workflowKey,
  title,
  subtitle,
  submitLabel = 'Continue',
  questions,
  autoOpen = false,
  initiallySubmitted = false,
  openNonce = 0,
  onSubmitAnswers
}: GuidedQuestionsCardProps): React.JSX.Element {
  const { colors, isDark } = useAppTheme();
  const { rf } = useResponsiveScale();
  const showToast = useToastStore((s) => s.showToast);

  const [modalOpen, setModalOpen] = useState(false);
  const [submitted, setSubmitted] = useState(initiallySubmitted);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [uploadingMediaId, setUploadingMediaId] = useState<string | null>(null);
  const [selectedMediaMap, setSelectedMediaMap] = useState<Record<string, SelectedMediaState>>({});
  const [customMultiText, setCustomMultiText] = useState<Record<string, string>>({});
  const [answers, setAnswers] = useState<Record<string, string>>(() => {
    const initial: Record<string, string> = {};
    for (const q of questions) {
      if (q.defaultValue !== undefined) {
        initial[q.id] = q.defaultValue;
      } else if (q.type === 'choice' && q.options && q.options.length > 0) {
        initial[q.id] = q.options[0]!.value;
      } else if (q.type === 'date') {
        initial[q.id] = q.options?.[0]?.value ?? 'Today';
      } else if (q.type === 'media') {
        initial[q.id] = 'NONE';
      } else {
        initial[q.id] = '';
      }
    }
    return initial;
  });

  useEffect(() => {
    if (initiallySubmitted) {
      setSubmitted(true);
    }
  }, [initiallySubmitted]);

  useEffect(() => {
    if (!autoOpen || submitted) {
      return;
    }
    const timer = setTimeout(() => {
      setModalOpen(true);
    }, 140);
    return () => clearTimeout(timer);
  }, [autoOpen, submitted]);

  useEffect(() => {
    if (openNonce > 0) {
      setModalOpen(true);
    }
  }, [openNonce]);

  const setAnswer = (id: string, value: string): void => {
    setAnswers((prev) => ({ ...prev, [id]: value }));
    if (errors[id]) {
      setErrors((prev) => {
        const next = { ...prev };
        delete next[id];
        return next;
      });
    }
  };

  const toggleMultiOption = (id: string, value: string): void => {
    const existing = parseMultiList(answers[id] ?? '');
    const exists = existing.some((v) => v.toLowerCase() === value.toLowerCase());
    const updated = exists
      ? existing.filter((v) => v.toLowerCase() !== value.toLowerCase())
      : [...existing, value];
    setAnswer(id, updated.join(', '));
  };

  const handlePickMedia = async (
    question: GuidedQuestionItem,
    mediaChoice: 'images' | 'videos' | 'document'
  ): Promise<void> => {
    if (uploadingMediaId) {
      return;
    }
    lightTap();
    try {
      let pickedUri = '';
      let pickedMime = 'application/octet-stream';

      if (mediaChoice === 'document') {
        const doc = await DocumentPicker.getDocumentAsync({
          copyToCacheDirectory: true,
          multiple: false
        });
        if (doc.canceled || !doc.assets || doc.assets.length === 0) {
          return;
        }
        pickedUri = doc.assets[0]!.uri;
        pickedMime = doc.assets[0]!.mimeType || 'application/pdf';
      } else {
        const perm = await ImagePicker.requestMediaLibraryPermissionsAsync();
        if (!perm.granted) {
          showToast({
            type: 'error',
            message: 'Please allow Photos & Videos access to attach a file.'
          });
          return;
        }

        const result = await ImagePicker.launchImageLibraryAsync({
          mediaTypes: [mediaChoice],
          allowsEditing: false,
          quality: 0.85,
          videoMaxDuration: 60
        });

        if (result.canceled || !result.assets || result.assets.length === 0) {
          return;
        }

        const asset = result.assets[0]!;
        pickedUri = asset.uri;
        pickedMime =
          asset.mimeType || (mediaChoice === 'videos' ? 'video/mp4' : 'image/jpeg');
      }

      setUploadingMediaId(question.id);
      const uploaded = await tenantService.uploadTenantFile(pickedUri, pickedMime);
      setSelectedMediaMap((prev) => ({
        ...prev,
        [question.id]: {
          uri: pickedUri,
          mediaType: uploaded.mediaType,
          fileId: uploaded.fileId,
          url: uploaded.url,
          mimeType: uploaded.mimeType,
          fileName: uploaded.fileName
        }
      }));
      setAnswer(question.id, `${uploaded.mediaType}:${uploaded.fileId}`);
      successPulse();
      showToast({
        type: 'success',
        message: `${uploaded.fileName} uploaded cleanly!`
      });
    } catch (error) {
      errorPulse();
      showToast({
        type: 'error',
        message: error instanceof Error ? error.message : 'Failed to upload file'
      });
    } finally {
      setUploadingMediaId(null);
    }
  };

  const handleSubmit = (): void => {
    if (uploadingMediaId) {
      showToast({ type: 'info', message: 'Wait for media upload to finish...' });
      return;
    }

    const nextErrors: Record<string, string> = {};
    for (const q of questions) {
      let val = (answers[q.id] ?? '').trim();
      if (q.type === 'multi_choice') {
        const extra = (customMultiText[q.id] ?? '').trim();
        if (extra) {
          const list = Array.from(new Set([...parseMultiList(val), extra]));
          val = list.join(', ');
          setAnswer(q.id, val);
        }
      }
      if (q.required !== false && !val) {
        nextErrors[q.id] = `Please enter ${q.label.toLowerCase()}`;
      }
      if (q.type === 'number' && val && Number.isNaN(Number(val.replace(/[^\d.]/g, '')))) {
        nextErrors[q.id] = 'Enter a valid numeric value';
      }
    }

    if (Object.keys(nextErrors).length > 0) {
      errorPulse();
      setErrors(nextErrors);
      return;
    }

    const lines = questions.map((q) => {
      let rawVal = (answers[q.id] ?? '').trim();
      if (q.type === 'multi_choice') {
        const extra = (customMultiText[q.id] ?? '').trim();
        if (extra) {
          rawVal = Array.from(new Set([...parseMultiList(rawVal), extra])).join(', ');
        }
      }
      const matchedOpt = q.options?.find((opt) => opt.value === rawVal);
      const mediaInfo = selectedMediaMap[q.id];
      const displayVal =
        q.type === 'media' && mediaInfo
          ? `${mediaInfo.mediaType} uploaded (fileId=${mediaInfo.fileId}, url=${mediaInfo.url}, fileName=${mediaInfo.fileName}, mimeType=${mediaInfo.mimeType})`
          : matchedOpt
            ? `${matchedOpt.label} (${matchedOpt.value})`
            : rawVal;
      return `- ${q.label} (${q.id}): ${displayVal}`;
    });

    const formattedPrompt = `[Submitted Answers · ${workflowKey}]\n${lines.join('\n')}`;
    successPulse();
    setSubmitted(true);
    setModalOpen(false);
    onSubmitAnswers?.(formattedPrompt);
  };

  const accentColor = isDark ? '#60A5FA' : DESIGN_TOKENS.primary;
  const softBadgeBg = submitted
    ? isDark
      ? '#14532D'
      : '#DCFCE7'
    : isDark
      ? '#172554'
      : '#EFF6FF';
  const softBadgeText = submitted
    ? isDark
      ? '#86EFAC'
      : '#15803D'
    : accentColor;

  return (
    <>
      <View
        style={[
          CARD_ELEVATION,
          styles.summaryCard,
          {
            backgroundColor: colors.surface,
            borderColor: colors.border
          }
        ]}
      >
        <View style={styles.summaryHeaderRow}>
          <View
            style={[
              styles.iconBox,
              { backgroundColor: isDark ? '#172554' : '#EFF6FF' }
            ]}
          >
            <ClipboardList size={18} strokeWidth={2.1} color={accentColor} />
          </View>
          <View style={styles.flexOne}>
            <Text
              numberOfLines={1}
              style={[
                styles.summaryTitle,
                { fontSize: rf(15), color: colors.textPrimary }
              ]}
            >
              {title}
            </Text>
            <Text
              numberOfLines={2}
              style={[
                styles.summarySub,
                { fontSize: rf(12.2), color: colors.textSecondary }
              ]}
            >
              {subtitle || `${questions.length} quick details needed to proceed`}
            </Text>
          </View>
          <View style={[styles.statusBadge, { backgroundColor: softBadgeBg }]}>
            <Text style={[styles.statusBadgeText, { color: softBadgeText }]}>
              {submitted ? 'Submitted' : `${questions.length} Qs`}
            </Text>
          </View>
        </View>

        {submitted ? (
          <View
            style={[
              styles.submittedSummaryBox,
              {
                backgroundColor: isDark ? colors.elevated : '#F8FAFC',
                borderColor: colors.border
              }
            ]}
          >
            {questions.map((q) => {
              const rawVal = (answers[q.id] ?? '').trim();
              const matchedOpt = q.options?.find((opt) => opt.value === rawVal);
              const mediaInfo = selectedMediaMap[q.id];
              const summaryText =
                q.type === 'media' && mediaInfo
                  ? `${mediaInfo.mediaType}: ${mediaInfo.fileName}`
                  : matchedOpt?.label ?? rawVal;
              return (
                <View key={q.id} style={styles.submittedRow}>
                  <Text
                    style={[
                      styles.submittedLabel,
                      { fontSize: rf(12), color: colors.textMuted }
                    ]}
                  >
                    {q.label}:
                  </Text>
                  <Text
                    numberOfLines={1}
                    style={[
                      styles.submittedValue,
                      { fontSize: rf(12.2), color: colors.textPrimary }
                    ]}
                  >
                    {summaryText}
                  </Text>
                </View>
              );
            })}
          </View>
        ) : null}

        <Pressable
          onPress={() => {
            lightTap();
            setModalOpen(true);
          }}
          style={[
            styles.openModalBtn,
            {
              backgroundColor: submitted ? (isDark ? '#27272A' : '#F1F5F9') : DESIGN_TOKENS.primary
            }
          ]}
          accessibilityRole="button"
        >
          {submitted ? (
            <CheckCircle2 size={15} strokeWidth={2.2} color={colors.textPrimary} />
          ) : (
            <Sparkles size={15} strokeWidth={2.2} color="#FFFFFF" />
          )}
          <Text
            style={[
              styles.openModalBtnText,
              {
                fontSize: rf(13.5),
                color: submitted ? colors.textPrimary : '#FFFFFF'
              }
            ]}
          >
            {submitted ? 'Edit Answers' : 'Answer Questions'}
          </Text>
        </Pressable>
      </View>

      <ModalSheet
        visible={modalOpen}
        onClose={() => setModalOpen(false)}
        title={title}
        footer={
          <View style={styles.modalFooterRow}>
            <View style={styles.flexOne}>
              <Button
                label="Cancel"
                variant="secondary"
                size="md"
                fullWidth
                onPress={() => setModalOpen(false)}
              />
            </View>
            <View style={styles.flexOne}>
              <Button
                label={uploadingMediaId ? 'Uploading...' : submitLabel}
                variant="primary"
                size="md"
                fullWidth
                disabled={Boolean(uploadingMediaId)}
                onPress={handleSubmit}
              />
            </View>
          </View>
        }
      >
        <View style={styles.modalBody}>
          {subtitle ? (
            <Text
              style={[
                styles.modalSubtitle,
                { fontSize: rf(13), color: colors.textSecondary }
              ]}
            >
              {subtitle}
            </Text>
          ) : null}

          {questions.map((q, index) => {
            const currentVal = answers[q.id] ?? '';
            const fieldError = errors[q.id];
            const dateOptions =
              q.options && q.options.length > 0 ? q.options : DEFAULT_DATE_OPTIONS;
            const mediaInfo = selectedMediaMap[q.id];
            const isUploadingThis = uploadingMediaId === q.id;
            const selectedMultiSet = new Set(
              parseMultiList(currentVal).map((v) => v.toLowerCase())
            );
            const isNumericKeyboard =
              q.type === 'number' ||
              (q.type === 'choice' &&
                Boolean(q.allowCustom) &&
                Boolean(q.defaultValue && /^\d+$/.test(q.defaultValue.trim())));

            return (
              <View key={q.id} style={styles.questionBlock}>
                <Text
                  style={[
                    styles.questionLabel,
                    { fontSize: rf(13.8), color: colors.textPrimary }
                  ]}
                >
                  {index + 1}. {q.label}
                  {q.required === false ? '' : ' *'}
                </Text>

                {q.helperText ? (
                  <Text style={{ fontSize: rf(11.8), color: colors.textMuted }}>
                    {q.helperText}
                  </Text>
                ) : null}

                {q.type === 'choice' && q.options && q.options.length > 0 ? (
                  <View style={styles.optionsWrap}>
                    {q.options.map((opt) => {
                      const active = currentVal === opt.value;
                      return (
                        <TouchableOpacity
                          key={opt.value}
                          activeOpacity={0.8}
                          onPress={() => {
                            lightTap();
                            setAnswer(q.id, opt.value);
                          }}
                          style={[
                            styles.optionPill,
                            {
                              backgroundColor: active
                                ? DESIGN_TOKENS.primary
                                : isDark
                                  ? '#18181B'
                                  : '#F8FAFC',
                              borderColor: active ? DESIGN_TOKENS.primary : colors.border
                            }
                          ]}
                          accessibilityRole="button"
                          accessibilityState={{ selected: active }}
                        >
                          <Text
                            style={[
                              styles.optionPillText,
                              {
                                fontSize: rf(12.8),
                                color: active ? '#FFFFFF' : colors.textPrimary
                              }
                            ]}
                          >
                            {opt.label}
                          </Text>
                        </TouchableOpacity>
                      );
                    })}
                  </View>
                ) : null}

                {q.type === 'multi_choice' && q.options && q.options.length > 0 ? (
                  <>
                    <View style={styles.optionsWrap}>
                      {q.options.map((opt) => {
                        const active = selectedMultiSet.has(opt.value.toLowerCase());
                        return (
                          <TouchableOpacity
                            key={opt.value}
                            activeOpacity={0.8}
                            onPress={() => {
                              lightTap();
                              toggleMultiOption(q.id, opt.value);
                            }}
                            style={[
                              styles.optionPill,
                              {
                                backgroundColor: active
                                  ? DESIGN_TOKENS.primary
                                  : isDark
                                    ? '#18181B'
                                    : '#F8FAFC',
                                borderColor: active ? DESIGN_TOKENS.primary : colors.border
                              }
                            ]}
                            accessibilityRole="button"
                            accessibilityState={{ selected: active }}
                          >
                            <Text
                              style={[
                                styles.optionPillText,
                                {
                                  fontSize: rf(12.6),
                                  color: active ? '#FFFFFF' : colors.textPrimary
                                }
                              ]}
                            >
                              {active ? `✓ ${opt.label}` : opt.label}
                            </Text>
                          </TouchableOpacity>
                        );
                      })}
                    </View>
                    {q.allowCustom ? (
                      <Input
                        value={customMultiText[q.id] ?? ''}
                        onChangeText={(val) =>
                          setCustomMultiText((prev) => ({ ...prev, [q.id]: val }))
                        }
                        placeholder={q.placeholder || 'Add custom audience (optional)'}
                      />
                    ) : null}
                  </>
                ) : null}

                {q.type === 'date' ? (
                  <>
                    <View style={styles.optionsWrap}>
                      {dateOptions.map((opt) => {
                        const active = currentVal.toLowerCase() === opt.value.toLowerCase();
                        return (
                          <TouchableOpacity
                            key={opt.value}
                            activeOpacity={0.8}
                            onPress={() => {
                              lightTap();
                              setAnswer(q.id, opt.value);
                            }}
                            style={[
                              styles.optionPill,
                              styles.iconPillRow,
                              {
                                backgroundColor: active
                                  ? DESIGN_TOKENS.primary
                                  : isDark
                                    ? '#18181B'
                                    : '#F8FAFC',
                                borderColor: active ? DESIGN_TOKENS.primary : colors.border
                              }
                            ]}
                          >
                            <Calendar
                              size={13}
                              strokeWidth={2}
                              color={active ? '#FFFFFF' : colors.textSecondary}
                            />
                            <Text
                              style={[
                                styles.optionPillText,
                                {
                                  fontSize: rf(12.6),
                                  color: active ? '#FFFFFF' : colors.textPrimary
                                }
                              ]}
                            >
                              {opt.label}
                            </Text>
                          </TouchableOpacity>
                        );
                      })}
                    </View>
                    <Input
                      value={currentVal}
                      onChangeText={(val) => setAnswer(q.id, val)}
                      placeholder={q.placeholder || 'Or type YYYY-MM-DD (e.g. 2026-12-15)'}
                      error={fieldError}
                    />
                  </>
                ) : null}

                {q.type === 'media' ? (
                  <View style={styles.mediaBox}>
                    <View style={styles.optionsWrap}>
                      {q.accept !== 'video' ? (
                        <TouchableOpacity
                          activeOpacity={0.8}
                          disabled={isUploadingThis}
                          onPress={() => void handlePickMedia(q, 'images')}
                          style={[
                            styles.mediaActionBtn,
                            {
                              backgroundColor: isDark ? '#172554' : '#EFF6FF',
                              borderColor: DESIGN_TOKENS.primary
                            }
                          ]}
                        >
                          <ImageIcon size={15} strokeWidth={2} color={accentColor} />
                          <Text style={[styles.optionPillText, { fontSize: rf(12.5), color: accentColor }]}>
                            Pick Image
                          </Text>
                        </TouchableOpacity>
                      ) : null}

                      {q.accept !== 'image' ? (
                        <TouchableOpacity
                          activeOpacity={0.8}
                          disabled={isUploadingThis}
                          onPress={() => void handlePickMedia(q, 'videos')}
                          style={[
                            styles.mediaActionBtn,
                            {
                              backgroundColor: isDark ? '#1E1B4B' : '#EEF2FF',
                              borderColor: '#6366F1'
                            }
                          ]}
                        >
                          <Film size={15} strokeWidth={2} color={isDark ? '#A5B4FC' : '#4F46E5'} />
                          <Text
                            style={[
                              styles.optionPillText,
                              { fontSize: rf(12.5), color: isDark ? '#A5B4FC' : '#4F46E5' }
                            ]}
                          >
                            Pick Video
                          </Text>
                        </TouchableOpacity>
                      ) : null}

                      {q.accept === 'any' || !q.accept ? (
                        <TouchableOpacity
                          activeOpacity={0.8}
                          disabled={isUploadingThis}
                          onPress={() => void handlePickMedia(q, 'document')}
                          style={[
                            styles.mediaActionBtn,
                            {
                              backgroundColor: isDark ? '#18181B' : '#F8FAFC',
                              borderColor: colors.border
                            }
                          ]}
                        >
                          <FileText size={15} strokeWidth={2} color={colors.textPrimary} />
                          <Text style={[styles.optionPillText, { fontSize: rf(12.5), color: colors.textPrimary }]}>
                            Pick File
                          </Text>
                        </TouchableOpacity>
                      ) : null}

                      <TouchableOpacity
                        activeOpacity={0.8}
                        disabled={isUploadingThis}
                        onPress={() => {
                          lightTap();
                          setSelectedMediaMap((prev) => {
                            const next = { ...prev };
                            delete next[q.id];
                            return next;
                          });
                          setAnswer(q.id, 'NONE');
                        }}
                        style={[
                          styles.mediaActionBtn,
                          {
                            backgroundColor:
                              currentVal === 'NONE'
                                ? DESIGN_TOKENS.primary
                                : isDark
                                  ? '#18181B'
                                  : '#F8FAFC',
                            borderColor:
                              currentVal === 'NONE' ? DESIGN_TOKENS.primary : colors.border
                          }
                        ]}
                      >
                        <Text
                          style={[
                            styles.optionPillText,
                            {
                              fontSize: rf(12.2),
                              color: currentVal === 'NONE' ? '#FFFFFF' : colors.textSecondary
                            }
                          ]}
                        >
                          Text / Auto Poster
                        </Text>
                      </TouchableOpacity>
                    </View>

                    {isUploadingThis ? (
                      <View style={styles.uploadingRow}>
                        <ActivityIndicator size="small" color={accentColor} />
                        <Text style={{ fontSize: rf(12.2), color: colors.textSecondary }}>
                          Uploading creative to server...
                        </Text>
                      </View>
                    ) : mediaInfo ? (
                      <View
                        style={[
                          styles.mediaPreviewCard,
                          {
                            backgroundColor: isDark ? '#18181B' : '#F8FAFC',
                            borderColor: colors.border
                          }
                        ]}
                      >
                        {mediaInfo.mediaType === 'IMAGE' ? (
                          <Image
                            source={{ uri: mediaInfo.uri }}
                            style={styles.mediaThumb}
                            resizeMode="cover"
                          />
                        ) : (
                          <View
                            style={[
                              styles.mediaThumb,
                              styles.videoThumbBox,
                              { backgroundColor: isDark ? '#312E81' : '#E0E7FF' }
                            ]}
                          >
                            {mediaInfo.mediaType === 'VIDEO' ? (
                              <Film size={20} strokeWidth={2} color="#4F46E5" />
                            ) : (
                              <FileText size={20} strokeWidth={2} color="#4F46E5" />
                            )}
                          </View>
                        )}
                        <View style={styles.flexOne}>
                          <Text
                            numberOfLines={1}
                            style={[styles.optionPillText, { fontSize: rf(12.5), color: colors.textPrimary }]}
                          >
                            {mediaInfo.fileName}
                          </Text>
                          <Text style={{ fontSize: rf(11.3), color: '#16A34A' }}>
                            <UploadCloud size={11} color="#16A34A" /> Ready ({mediaInfo.mediaType})
                          </Text>
                        </View>
                      </View>
                    ) : null}
                  </View>
                ) : null}

                {(q.type === 'text' || q.type === 'number' || (q.type === 'choice' && q.allowCustom)) ? (
                  <Input
                    value={currentVal}
                    onChangeText={(val) => setAnswer(q.id, val)}
                    placeholder={
                      q.placeholder ||
                      (q.allowCustom ? 'Or type a custom value' : `Enter ${q.label.toLowerCase()}`)
                    }
                    keyboardType={isNumericKeyboard ? 'numeric' : 'default'}
                    multiline={q.type === 'text' && q.id.toLowerCase().includes('offer')}
                    error={fieldError}
                  />
                ) : q.type !== 'date' && fieldError ? (
                  <Text style={styles.errorText}>{fieldError}</Text>
                ) : null}
              </View>
            );
          })}
        </View>
      </ModalSheet>
    </>
  );
}

const styles = StyleSheet.create({
  flexOne: {
    flex: 1
  },
  summaryCard: {
    marginTop: 8,
    borderRadius: 16,
    borderWidth: 1,
    padding: 14,
    gap: 12
  },
  summaryHeaderRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 11
  },
  iconBox: {
    width: 38,
    height: 38,
    borderRadius: 11,
    alignItems: 'center',
    justifyContent: 'center',
    flexShrink: 0
  },
  summaryTitle: {
    fontFamily: FONT_FAMILY.bold,
    fontWeight: '700'
  },
  summarySub: {
    marginTop: 2,
    fontFamily: FONT_FAMILY.regular
  },
  statusBadge: {
    borderRadius: 999,
    paddingHorizontal: 9,
    paddingVertical: 4
  },
  statusBadgeText: {
    fontFamily: FONT_FAMILY.bold,
    fontSize: 11.5
  },
  submittedSummaryBox: {
    borderRadius: 12,
    borderWidth: 1,
    padding: 10,
    gap: 5
  },
  submittedRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6
  },
  submittedLabel: {
    fontFamily: FONT_FAMILY.semibold
  },
  submittedValue: {
    flex: 1,
    fontFamily: FONT_FAMILY.medium
  },
  openModalBtn: {
    minHeight: 42,
    borderRadius: 12,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 7,
    paddingHorizontal: 14
  },
  openModalBtnText: {
    fontFamily: FONT_FAMILY.bold
  },
  modalBody: {
    gap: 16,
    paddingBottom: 6
  },
  modalSubtitle: {
    fontFamily: FONT_FAMILY.regular
  },
  questionBlock: {
    gap: 8
  },
  questionLabel: {
    fontFamily: FONT_FAMILY.bold,
    fontWeight: '700'
  },
  optionsWrap: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8
  },
  optionPill: {
    borderRadius: 999,
    borderWidth: 1,
    paddingHorizontal: 13,
    paddingVertical: 8
  },
  iconPillRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5
  },
  optionPillText: {
    fontFamily: FONT_FAMILY.semibold
  },
  mediaBox: {
    gap: 8
  },
  mediaActionBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    borderRadius: 10,
    borderWidth: 1,
    paddingHorizontal: 12,
    paddingVertical: 9
  },
  uploadingRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    paddingVertical: 4
  },
  mediaPreviewCard: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    borderRadius: 12,
    borderWidth: 1,
    padding: 8
  },
  mediaThumb: {
    width: 44,
    height: 44,
    borderRadius: 8
  },
  videoThumbBox: {
    alignItems: 'center',
    justifyContent: 'center'
  },
  errorText: {
    color: '#DC2626',
    fontFamily: FONT_FAMILY.medium,
    fontSize: 12.5
  },
  modalFooterRow: {
    flexDirection: 'row',
    gap: 10
  }
});
