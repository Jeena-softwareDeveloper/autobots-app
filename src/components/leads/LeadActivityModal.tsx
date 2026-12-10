import React, { useEffect, useState } from 'react';
import { StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { lightTap } from '../../native/haptics';
import { useResponsiveScale } from '../../theme/responsive';
import { FONT_FAMILY } from '../../theme/typography';
import { useAppTheme } from '../../theme/useAppTheme';
import type {
  Lead,
  LeadCallOutcome,
  LogLeadActivityPayload
} from '../../types/lead.types';
import { formatDisplayPhone } from '../../utils/phone';
import { Button } from '../ui/Button';
import { Input } from '../ui/Input';
import { ModalSheet } from '../ui/ModalSheet';

export type LeadActivityModalMode = 'CALL_LOG' | 'MARK_WON';

export interface LeadActivityModalProps {
  visible: boolean;
  lead: Lead | null;
  initialMode?: LeadActivityModalMode;
  submitting?: boolean;
  onClose: () => void;
  onSubmit: (payload: LogLeadActivityPayload) => void;
}

const CALL_OUTCOMES: Array<{
  key: Exclude<LeadCallOutcome, 'CLOSED_WON'>;
  label: string;
}> = [
  { key: 'ANSWERED_INTERESTED', label: 'Interested' },
  { key: 'CALL_BACK_LATER', label: 'Call Later' },
  { key: 'NO_ANSWER', label: 'No Answer' },
  { key: 'CLOSED_LOST', label: 'Lost' }
];

const FOLLOW_UP_PRESETS: Array<{ label: string; offsetHours: number }> = [
  { label: '+2 Hours', offsetHours: 2 },
  { label: 'Tomorrow', offsetHours: 24 },
  { label: '+3 Days', offsetHours: 72 },
  { label: '+7 Days', offsetHours: 168 }
];

export function LeadActivityModal({
  visible,
  lead,
  initialMode = 'CALL_LOG',
  submitting = false,
  onClose,
  onSubmit
}: LeadActivityModalProps): React.JSX.Element {
  const { colors, isDark } = useAppTheme();
  const { rf } = useResponsiveScale();

  const [mode, setMode] = useState<LeadActivityModalMode>(initialMode);
  const [outcome, setOutcome] =
    useState<Exclude<LeadCallOutcome, 'CLOSED_WON'>>('CALL_BACK_LATER');
  const [followUpHours, setFollowUpHours] = useState<number>(2);
  const [dealAmountText, setDealAmountText] = useState('');
  const [notes, setNotes] = useState('');
  const [amountError, setAmountError] = useState<string | null>(null);

  useEffect(() => {
    if (!visible) return;
    setMode(initialMode);
    setOutcome('CALL_BACK_LATER');
    setFollowUpHours(2);
    const existingRupees = lead?.dealAmountPaise
      ? String(Math.round(Number(lead.dealAmountPaise) / 100))
      : '';
    setDealAmountText(existingRupees);
    setNotes('');
    setAmountError(null);
  }, [initialMode, lead?.dealAmountPaise, visible]);

  const needsFollowUpSchedule =
    mode === 'CALL_LOG' && (outcome === 'CALL_BACK_LATER' || outcome === 'NO_ANSWER');

  const handleSave = (): void => {
    if (mode === 'MARK_WON') {
      const cleaned = dealAmountText.replace(/[^\d.]/g, '').trim();
      const parsedAmount = cleaned ? Number(cleaned) : undefined;
      if (cleaned && (!Number.isFinite(parsedAmount) || (parsedAmount ?? 0) < 0)) {
        setAmountError('Enter a valid amount in ₹');
        return;
      }
      setAmountError(null);
      onSubmit({
        outcome: 'CLOSED_WON',
        ...(parsedAmount !== undefined ? { dealAmount: parsedAmount } : {}),
        ...(notes.trim() ? { notes: notes.trim() } : {})
      });
      return;
    }

    const nextFollowUpIso = needsFollowUpSchedule
      ? new Date(Date.now() + followUpHours * 60 * 60 * 1000).toISOString()
      : undefined;

    onSubmit({
      outcome,
      ...(nextFollowUpIso ? { nextFollowUpAt: nextFollowUpIso } : {}),
      ...(notes.trim() ? { notes: notes.trim() } : {})
    });
  };

  return (
    <ModalSheet
      visible={visible}
      title={lead ? lead.contactName : 'Lead Activity'}
      onClose={onClose}
      footer={
        <View style={styles.footerRow}>
          <Button
            label="Cancel"
            variant="outline"
            disabled={submitting}
            onPress={onClose}
            style={styles.halfBtn}
          />
          <Button
            label={mode === 'MARK_WON' ? 'Mark Won (₹)' : 'Save Activity'}
            variant="primary"
            loading={submitting}
            disabled={submitting}
            onPress={handleSave}
            style={styles.halfBtn}
          />
        </View>
      }
    >
      <View style={styles.body}>
        {lead ? (
          <Text style={[styles.phoneHint, { fontSize: rf(12.5), color: colors.textSecondary }]}>
            {formatDisplayPhone(lead.contactPhone)}
            {lead.companyName ? ` · ${lead.companyName}` : ''}
          </Text>
        ) : null}

        <View
          style={[
            styles.modeSwitchRow,
            {
              backgroundColor: isDark ? '#18181B' : '#F1F5F9',
              borderColor: colors.border
            }
          ]}
        >
          {(
            [
              { key: 'CALL_LOG', label: 'Log Call / Follow-Up' },
              { key: 'MARK_WON', label: 'Mark Won (₹)' }
            ] as const
          ).map((tab) => {
            const active = mode === tab.key;
            return (
              <TouchableOpacity
                key={tab.key}
                activeOpacity={0.8}
                onPress={() => {
                  lightTap();
                  setMode(tab.key);
                }}
                style={[
                  styles.modeTab,
                  active && {
                    backgroundColor: tab.key === 'MARK_WON' ? '#16A34A' : '#0052CC'
                  }
                ]}
                accessibilityRole="button"
              >
                <Text
                  style={[
                    styles.modeTabText,
                    {
                      fontSize: rf(12.5),
                      color: active ? '#FFFFFF' : colors.textSecondary
                    }
                  ]}
                >
                  {tab.label}
                </Text>
              </TouchableOpacity>
            );
          })}
        </View>

        {mode === 'MARK_WON' ? (
          <>
            <Input
              label="Deal Value (₹)"
              placeholder="e.g. 25000"
              keyboardType="numeric"
              value={dealAmountText}
              onChangeText={(val) => {
                setAmountError(null);
                setDealAmountText(val);
              }}
              error={amountError ?? undefined}
              helperText="Marks this sale as Won and cancels remaining auto follow-ups."
            />
            <Input
              label="Closing Notes (Optional)"
              placeholder="Product / plan sold, payment reference..."
              value={notes}
              onChangeText={setNotes}
              multiline
            />
          </>
        ) : (
          <>
            <View style={styles.section}>
              <Text style={[styles.sectionLabel, { fontSize: rf(12.5), color: colors.textPrimary }]}>
                Call Outcome
              </Text>
              <View style={styles.chipWrap}>
                {CALL_OUTCOMES.map((opt) => {
                  const selected = outcome === opt.key;
                  return (
                    <TouchableOpacity
                      key={opt.key}
                      activeOpacity={0.8}
                      onPress={() => {
                        lightTap();
                        setOutcome(opt.key);
                      }}
                      style={[
                        styles.chip,
                        {
                          backgroundColor: selected
                            ? '#0052CC'
                            : isDark
                              ? '#18181B'
                              : '#F8FAFC',
                          borderColor: selected ? '#0052CC' : colors.border
                        }
                      ]}
                      accessibilityRole="button"
                    >
                      <Text
                        style={[
                          styles.chipText,
                          {
                            fontSize: rf(12.5),
                            color: selected ? '#FFFFFF' : colors.textSecondary
                          }
                        ]}
                      >
                        {opt.label}
                      </Text>
                    </TouchableOpacity>
                  );
                })}
                <TouchableOpacity
                  activeOpacity={0.8}
                  onPress={() => {
                    lightTap();
                    setMode('MARK_WON');
                  }}
                  style={[
                    styles.chip,
                    {
                      backgroundColor: isDark ? '#052E16' : '#F0FDF4',
                      borderColor: '#16A34A'
                    }
                  ]}
                  accessibilityRole="button"
                >
                  <Text
                    style={[
                      styles.chipText,
                      { fontSize: rf(12.5), color: isDark ? '#86EFAC' : '#15803D' }
                    ]}
                  >
                    Won ₹
                  </Text>
                </TouchableOpacity>
              </View>
            </View>

            {needsFollowUpSchedule ? (
              <View style={styles.section}>
                <Text
                  style={[styles.sectionLabel, { fontSize: rf(12.5), color: colors.textPrimary }]}
                >
                  Schedule Next WhatsApp Follow-Up
                </Text>
                <View style={styles.chipWrap}>
                  {FOLLOW_UP_PRESETS.map((preset) => {
                    const selected = followUpHours === preset.offsetHours;
                    return (
                      <TouchableOpacity
                        key={preset.offsetHours}
                        activeOpacity={0.8}
                        onPress={() => {
                          lightTap();
                          setFollowUpHours(preset.offsetHours);
                        }}
                        style={[
                          styles.chip,
                          {
                            backgroundColor: selected
                              ? isDark
                                ? '#1E3A8A'
                                : '#DBEAFE'
                              : isDark
                                ? '#18181B'
                                : '#F8FAFC',
                            borderColor: selected ? '#2563EB' : colors.border
                          }
                        ]}
                        accessibilityRole="button"
                      >
                        <Text
                          style={[
                            styles.chipText,
                            {
                              fontSize: rf(12),
                              color: selected
                                ? isDark
                                  ? '#BFDBFE'
                                  : '#1D4ED8'
                                : colors.textSecondary
                            }
                          ]}
                        >
                          {preset.label}
                        </Text>
                      </TouchableOpacity>
                    );
                  })}
                </View>
              </View>
            ) : null}

            <Input
              label="Notes (Optional)"
              placeholder="Summary of call or customer request..."
              value={notes}
              onChangeText={setNotes}
              multiline
            />
          </>
        )}
      </View>
    </ModalSheet>
  );
}

const styles = StyleSheet.create({
  body: {
    gap: 14
  },
  phoneHint: {
    fontFamily: FONT_FAMILY.medium
  },
  modeSwitchRow: {
    flexDirection: 'row',
    borderRadius: 12,
    borderWidth: 1,
    padding: 4,
    gap: 4
  },
  modeTab: {
    flex: 1,
    minHeight: 38,
    borderRadius: 9,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 10
  },
  modeTabText: {
    fontFamily: FONT_FAMILY.semibold
  },
  section: {
    gap: 8
  },
  sectionLabel: {
    fontFamily: FONT_FAMILY.semibold
  },
  chipWrap: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8
  },
  chip: {
    minHeight: 36,
    borderRadius: 999,
    borderWidth: 1,
    paddingHorizontal: 12,
    alignItems: 'center',
    justifyContent: 'center'
  },
  chipText: {
    fontFamily: FONT_FAMILY.semibold
  },
  footerRow: {
    flexDirection: 'row',
    gap: 10
  },
  halfBtn: {
    flex: 1
  }
});
