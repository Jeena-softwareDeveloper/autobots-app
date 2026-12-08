import { CheckCircle2, ClipboardList, Sparkles } from 'lucide-react-native';
import React, { useEffect, useState } from 'react';
import {
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View
} from 'react-native';
import { errorPulse, lightTap, successPulse } from '../../native/haptics';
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
  onSubmitAnswers?: (formattedPrompt: string) => void;
}

export function GuidedQuestionsCard({
  workflowKey,
  title,
  subtitle,
  submitLabel = 'Continue',
  questions,
  onSubmitAnswers
}: GuidedQuestionsCardProps): React.JSX.Element {
  const { colors, isDark } = useAppTheme();
  const { rf } = useResponsiveScale();

  const [modalOpen, setModalOpen] = useState(false);
  const [submitted, setSubmitted] = useState(false);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [answers, setAnswers] = useState<Record<string, string>>(() => {
    const initial: Record<string, string> = {};
    for (const q of questions) {
      if (q.defaultValue !== undefined) {
        initial[q.id] = q.defaultValue;
      } else if (q.type === 'choice' && q.options && q.options.length > 0) {
        initial[q.id] = q.options[0]!.value;
      } else {
        initial[q.id] = '';
      }
    }
    return initial;
  });

  useEffect(() => {
    const timer = setTimeout(() => {
      setModalOpen(true);
    }, 140);
    return () => clearTimeout(timer);
  }, []);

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

  const handleSubmit = (): void => {
    const nextErrors: Record<string, string> = {};
    for (const q of questions) {
      const val = (answers[q.id] ?? '').trim();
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
      const rawVal = (answers[q.id] ?? '').trim();
      const matchedOpt = q.options?.find((opt) => opt.value === rawVal);
      const displayVal = matchedOpt ? `${matchedOpt.label} (${matchedOpt.value})` : rawVal;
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
                    {matchedOpt?.label ?? rawVal}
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
                label={submitLabel}
                variant="primary"
                size="md"
                fullWidth
                onPress={handleSubmit}
              />
            </View>
          </View>
        }
      >
        <ScrollView
          style={styles.modalScroll}
          contentContainerStyle={styles.modalBody}
          keyboardShouldPersistTaps="handled"
          showsVerticalScrollIndicator={false}
        >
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

                {q.type !== 'choice' || q.allowCustom ? (
                  <Input
                    value={currentVal}
                    onChangeText={(val) => setAnswer(q.id, val)}
                    placeholder={
                      q.placeholder ||
                      (q.allowCustom ? 'Or type a custom amount/value' : `Enter ${q.label.toLowerCase()}`)
                    }
                    keyboardType={q.type === 'number' || q.allowCustom ? 'numeric' : 'default'}
                    multiline={q.type === 'text' && q.id.toLowerCase().includes('offer')}
                    error={fieldError}
                  />
                ) : fieldError ? (
                  <Text style={styles.errorText}>{fieldError}</Text>
                ) : null}
              </View>
            );
          })}
        </ScrollView>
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
  modalScroll: {
    maxHeight: 430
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
  optionPillText: {
    fontFamily: FONT_FAMILY.semibold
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
