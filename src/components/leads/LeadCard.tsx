import {
  CalendarClock,
  Check,
  CheckCircle2,
  MessageSquare,
  Phone,
  Send,
  Sparkles
} from 'lucide-react-native';
import React, { useRef } from 'react';
import {
  ActivityIndicator,
  Linking,
  StyleSheet,
  Text,
  TouchableOpacity,
  View
} from 'react-native';
import ReanimatedSwipeable, {
  type SwipeableMethods
} from 'react-native-gesture-handler/ReanimatedSwipeable';
import { useAssistantName } from '../../store/assistantNameStore';
import { lightTap } from '../../native/haptics';
import { useResponsiveScale } from '../../theme/responsive';
import { getStatusPalette, type UnifiedStatusKey } from '../../theme/statusTokens';
import { FONT_FAMILY } from '../../theme/typography';
import { useAppTheme } from '../../theme/useAppTheme';
import type { Lead, LeadStatus } from '../../types/lead.types';
import { formatPaiseToInr } from '../../utils/currency';
import { formatShortDate, formatTimeAgoOrClock } from '../../utils/date';
import { formatDisplayPhone } from '../../utils/phone';
import { AiCallStatusRow } from './AiCallStatusRow';

export interface LeadCardProps {
  lead: Lead;
  selected?: boolean;
  selectionMode?: boolean;
  outreachLoading?: boolean;
  whatsappConnected?: boolean;
  onPress: () => void;
  onLongPress?: () => void;
  onPressOutreach?: () => void;
  onPressWhatsApp?: () => void;
  onPressLogCall?: () => void;
  onPressMarkWon?: () => void;
  /** Overrides the default dialer launch, e.g. to prompt for a call outcome afterwards. */
  onPressCall?: () => void;
  onPressAiCall?: () => void;
  aiCallLoading?: boolean;
}

const LEAD_STATUS_MAP: Record<
  LeadStatus,
  { statusKey: UnifiedStatusKey; label: string }
> = {
  NEW: { statusKey: 'off', label: 'New' },
  AI_CHATTING: { statusKey: 'active', label: 'AI WhatsApp' },
  HOT: { statusKey: 'attention', label: 'Qualified' },
  QUALIFIED: { statusKey: 'attention', label: 'Qualified' },
  FOLLOW_UP: { statusKey: 'attention', label: 'Follow-Up' },
  CONVERTED: { statusKey: 'active', label: 'Won' },
  WON: { statusKey: 'active', label: 'Won' },
  LOST: { statusKey: 'off', label: 'Lost' }
};

function resolveSourceLabel(code: string, fallback: string): string {
  switch (code) {
    case 'DISCOVERY':
    case 'maps_search':
      return 'Discovery';
    case 'CALL':
      return 'Call';
    case 'MANUAL':
    case 'manual':
      return 'Manual';
    case 'CHAT':
    case 'whatsapp_inbound':
      return 'Chat';
    case 'meta_ad':
      return 'Meta Ads';
    default:
      return fallback || 'Lead';
  }
}

export function LeadCard({
  lead,
  selected = false,
  selectionMode = false,
  outreachLoading = false,
  whatsappConnected: _whatsappConnected = true,
  onPress,
  onLongPress,
  onPressOutreach,
  onPressWhatsApp,
  onPressLogCall,
  onPressMarkWon,
  onPressCall,
  onPressAiCall,
  aiCallLoading = false
}: LeadCardProps): React.JSX.Element {
  const assistantName = useAssistantName();
  const { colors, isDark } = useAppTheme();
  const { rf } = useResponsiveScale();
  const swipeRef = useRef<SwipeableMethods>(null);
  const isWon = lead.status === 'WON' || lead.status === 'CONVERTED';
  const isClosed = isWon || lead.status === 'LOST';
  const aiCallInProgress = lead.latestAiCall?.status === 'INITIATED';

  const meta = LEAD_STATUS_MAP[lead.status] ?? {
    statusKey: 'off' as UnifiedStatusKey,
    label: lead.status
  };
  const palette = getStatusPalette(meta.statusKey, isDark);
  const sourceLabel = resolveSourceLabel(lead.source.code, lead.source.label);
  const timeStamp = formatTimeAgoOrClock(
    lead.lastContactedAt ?? lead.conversation?.lastMessageAt ?? lead.createdAt
  );
  const subParts = [
    formatDisplayPhone(lead.contactPhone),
    lead.companyName,
    lead.city
  ].filter(Boolean);

  const handleCall = (): void => {
    lightTap();
    swipeRef.current?.close();
    if (onPressCall) {
      onPressCall();
      return;
    }
    if (lead.contactPhone) {
      void Linking.openURL(`tel:${lead.contactPhone}`);
    }
  };

  const renderRightActions = (): React.JSX.Element => (
    <View style={styles.swipeRow}>
      <TouchableOpacity
        activeOpacity={0.85}
        onPress={handleCall}
        style={[styles.swipeBtn, { backgroundColor: '#16A34A' }]}
        accessibilityRole="button"
        accessibilityLabel={`Call ${lead.contactName}`}
      >
        <Phone size={18} strokeWidth={2.1} color="#FFFFFF" />
        <Text style={[styles.swipeBtnText, { fontSize: rf(12) }]}>Call</Text>
      </TouchableOpacity>

      {onPressOutreach ? (
        <TouchableOpacity
          activeOpacity={0.85}
          disabled={outreachLoading}
          onPress={() => {
            lightTap();
            swipeRef.current?.close();
            onPressOutreach();
          }}
          style={[styles.swipeBtn, { backgroundColor: '#0052CC' }]}
          accessibilityRole="button"
          accessibilityLabel={`Remind ${lead.contactName}`}
        >
          <Send size={18} strokeWidth={2.1} color="#FFFFFF" />
          <Text style={[styles.swipeBtnText, { fontSize: rf(12) }]}>
            {assistantName}
          </Text>
        </TouchableOpacity>
      ) : null}
    </View>
  );

  return (
    <ReanimatedSwipeable
      ref={swipeRef}
      overshootRight={false}
      enabled={!selectionMode}
      renderRightActions={renderRightActions}
    >
      <TouchableOpacity
        activeOpacity={0.78}
        onPress={() => {
          lightTap();
          onPress();
        }}
        onLongPress={onLongPress}
        style={[
          styles.cardRow,
          {
            backgroundColor: selected
              ? isDark
                ? '#172554'
                : '#EFF6FF'
              : colors.surface,
            borderBottomColor: colors.border
          }
        ]}
        accessibilityRole="button"
      >
        <View style={styles.rowInner}>
          {selectionMode ? (
            <View
              style={[
                styles.checkBox,
                selected
                  ? styles.checkBoxSelected
                  : { borderColor: colors.textMuted }
              ]}
            >
              {selected ? <Check size={14} strokeWidth={2.5} color="#FFFFFF" /> : null}
            </View>
          ) : null}

          <View style={styles.contentCol}>
            <View style={styles.topLine}>
              <Text
                numberOfLines={1}
                style={[
                  styles.nameText,
                  { fontSize: rf(15.5), color: colors.textPrimary }
                ]}
              >
                {lead.contactName}
              </Text>
              <Text
                numberOfLines={1}
                style={[
                  styles.timeText,
                  { fontSize: rf(12), color: colors.textMuted }
                ]}
              >
                {timeStamp}
              </Text>
            </View>

            <View style={styles.metaLine}>
              <View
                style={[
                  styles.statusPill,
                  { backgroundColor: palette.bg, borderColor: palette.border }
                ]}
              >
                <View
                  style={[styles.statusDot, { backgroundColor: palette.dotColor }]}
                />
                <Text
                  numberOfLines={1}
                  style={[
                    styles.statusLabel,
                    { fontSize: rf(11), color: palette.color }
                  ]}
                >
                  {meta.label}
                </Text>
              </View>

              <View
                style={[
                  styles.sourcePill,
                  {
                    backgroundColor: isDark ? '#1E293B' : '#F1F5F9',
                    borderColor: isDark ? '#334155' : '#E2E8F0'
                  }
                ]}
              >
                <Text
                  numberOfLines={1}
                  style={[
                    styles.sourceLabel,
                    { fontSize: rf(11), color: colors.textSecondary }
                  ]}
                >
                  {sourceLabel}
                </Text>
              </View>

              {lead.dealAmountPaise ? (
                <View
                  style={[
                    styles.dealPill,
                    {
                      backgroundColor: isDark ? '#14532D' : '#DCFCE7',
                      borderColor: isDark ? '#166534' : '#86EFAC'
                    }
                  ]}
                >
                  <Text
                    numberOfLines={1}
                    style={[
                      styles.sourceLabel,
                      { fontSize: rf(11), color: isDark ? '#86EFAC' : '#15803D' }
                    ]}
                  >
                    {formatPaiseToInr(lead.dealAmountPaise)}
                  </Text>
                </View>
              ) : lead.nextFollowUpAt ? (
                <View
                  style={[
                    styles.dealPill,
                    {
                      backgroundColor: isDark ? '#1E293B' : '#EFF6FF',
                      borderColor: isDark ? '#334155' : '#BFDBFE'
                    }
                  ]}
                >
                  <Text
                    numberOfLines={1}
                    style={[
                      styles.sourceLabel,
                      { fontSize: rf(11), color: isDark ? '#93C5FD' : '#1D4ED8' }
                    ]}
                  >
                    Next: {formatShortDate(lead.nextFollowUpAt)}
                  </Text>
                </View>
              ) : null}
            </View>

            <Text
              numberOfLines={1}
              style={[
                styles.subLine,
                { fontSize: rf(12.5), color: colors.textSecondary }
              ]}
            >
              {subParts.join(' · ')}
            </Text>

            {lead.conversation?.lastMessagePreview || lead.aiSummary ? (
              <Text
                numberOfLines={1}
                style={[
                  styles.previewLine,
                  { fontSize: rf(12.5), color: colors.textMuted }
                ]}
              >
                {lead.conversation?.lastMessagePreview ?? lead.aiSummary}
              </Text>
            ) : null}

            {lead.latestAiCall && !selectionMode ? <AiCallStatusRow call={lead.latestAiCall} /> : null}

            {!selectionMode ? (
              <View style={styles.quickActionBar}>
                <TouchableOpacity
                  activeOpacity={0.82}
                  onPress={handleCall}
                  style={[
                    styles.actionChip,
                    {
                      backgroundColor: isDark ? '#052E16' : '#ECFDF5',
                      borderColor: isDark ? '#166534' : '#BBF7D0'
                    }
                  ]}
                  accessibilityRole="button"
                  accessibilityLabel={`Call ${lead.contactName}`}
                >
                  <Phone size={12.5} strokeWidth={2.2} color={isDark ? '#4ADE80' : '#16A34A'} />
                  <Text
                    style={[
                      styles.actionChipText,
                      { fontSize: rf(11.5), color: isDark ? '#4ADE80' : '#15803D' }
                    ]}
                  >
                    Call
                  </Text>
                </TouchableOpacity>

                <TouchableOpacity
                  activeOpacity={0.82}
                  disabled={outreachLoading}
                  onPress={() => {
                    lightTap();
                    if (onPressWhatsApp) {
                      onPressWhatsApp();
                    } else if (onPressOutreach) {
                      onPressOutreach();
                    } else if (lead.contactPhone) {
                      const digits = lead.contactPhone.replace(/\D/g, '');
                      void Linking.openURL(`https://wa.me/${digits}`);
                    }
                  }}
                  style={[
                    styles.actionChip,
                    {
                      backgroundColor: isDark ? '#172554' : '#EFF6FF',
                      borderColor: isDark ? '#1D4ED8' : '#BFDBFE'
                    }
                  ]}
                  accessibilityRole="button"
                  accessibilityLabel={`WhatsApp ${lead.contactName}`}
                >
                  {outreachLoading ? (
                    <ActivityIndicator size="small" color={isDark ? '#93C5FD' : '#0052CC'} />
                  ) : (
                    <>
                      <MessageSquare
                        size={12.5}
                        strokeWidth={2.2}
                        color={isDark ? '#93C5FD' : '#0052CC'}
                      />
                      <Text
                        style={[
                          styles.actionChipText,
                          { fontSize: rf(11.5), color: isDark ? '#93C5FD' : '#0052CC' }
                        ]}
                      >
                        WhatsApp
                      </Text>
                    </>
                  )}
                </TouchableOpacity>

                {onPressAiCall && !isClosed ? (
                  <TouchableOpacity
                    activeOpacity={0.82}
                    disabled={aiCallLoading || aiCallInProgress}
                    onPress={() => {
                      lightTap();
                      onPressAiCall();
                    }}
                    style={[
                      styles.actionChip,
                      {
                        backgroundColor: isDark ? '#2E1065' : '#F5F3FF',
                        borderColor: isDark ? '#5B21B6' : '#DDD6FE',
                        opacity: aiCallInProgress ? 0.6 : 1
                      }
                    ]}
                    accessibilityRole="button"
                    accessibilityLabel={`AI call ${lead.contactName}`}
                  >
                    {aiCallLoading ? (
                      <ActivityIndicator size="small" color={isDark ? '#C4B5FD' : '#7C3AED'} />
                    ) : (
                      <>
                        <Sparkles size={12.5} strokeWidth={2.2} color={isDark ? '#C4B5FD' : '#7C3AED'} />
                        <Text
                          style={[
                            styles.actionChipText,
                            { fontSize: rf(11.5), color: isDark ? '#C4B5FD' : '#6D28D9' }
                          ]}
                        >
                          {aiCallInProgress ? 'Calling…' : 'AI Call'}
                        </Text>
                      </>
                    )}
                  </TouchableOpacity>
                ) : null}

                {onPressLogCall ? (
                  <TouchableOpacity
                    activeOpacity={0.82}
                    onPress={() => {
                      lightTap();
                      onPressLogCall();
                    }}
                    style={[
                      styles.actionChip,
                      {
                        backgroundColor: isDark ? '#27272A' : '#F8FAFC',
                        borderColor: colors.border
                      }
                    ]}
                    accessibilityRole="button"
                    accessibilityLabel={`Log call or schedule follow-up for ${lead.contactName}`}
                  >
                    <CalendarClock size={12.5} strokeWidth={2.1} color={colors.textSecondary} />
                    <Text
                      style={[
                        styles.actionChipText,
                        { fontSize: rf(11.5), color: colors.textSecondary }
                      ]}
                    >
                      Follow-Up
                    </Text>
                  </TouchableOpacity>
                ) : null}

                {onPressMarkWon ? (
                  <TouchableOpacity
                    activeOpacity={0.82}
                    onPress={() => {
                      lightTap();
                      onPressMarkWon();
                    }}
                    style={[
                      styles.actionChip,
                      {
                        backgroundColor: isWon
                          ? isDark
                            ? '#14532D'
                            : '#DCFCE7'
                          : isDark
                            ? '#451A03'
                            : '#FFFBEB',
                        borderColor: isWon
                          ? isDark
                            ? '#166534'
                            : '#86EFAC'
                          : isDark
                            ? '#92400E'
                            : '#FDE68A'
                      }
                    ]}
                    accessibilityRole="button"
                    accessibilityLabel={`Mark won for ${lead.contactName}`}
                  >
                    <CheckCircle2
                      size={12.5}
                      strokeWidth={2.2}
                      color={
                        isWon
                          ? isDark
                            ? '#4ADE80'
                            : '#16A34A'
                          : isDark
                            ? '#FCD34D'
                            : '#B45309'
                      }
                    />
                    <Text
                      style={[
                        styles.actionChipText,
                        {
                          fontSize: rf(11.5),
                          color: isWon
                            ? isDark
                              ? '#86EFAC'
                              : '#15803D'
                            : isDark
                              ? '#FCD34D'
                              : '#B45309'
                        }
                      ]}
                    >
                      {isWon ? 'Won' : 'Won ₹'}
                    </Text>
                  </TouchableOpacity>
                ) : null}
              </View>
            ) : null}
          </View>
        </View>
      </TouchableOpacity>
    </ReanimatedSwipeable>
  );
}

const styles = StyleSheet.create({
  cardRow: {
    paddingHorizontal: 16,
    paddingVertical: 14,
    borderBottomWidth: StyleSheet.hairlineWidth
  },
  rowInner: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12
  },
  checkBox: {
    width: 24,
    height: 24,
    borderRadius: 6,
    borderWidth: 1.5,
    alignItems: 'center',
    justifyContent: 'center'
  },
  checkBoxSelected: {
    backgroundColor: '#0052CC',
    borderColor: '#0052CC'
  },
  contentCol: {
    flex: 1,
    gap: 5
  },
  topLine: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 8
  },
  nameText: {
    flex: 1,
    fontFamily: FONT_FAMILY.semibold
  },
  timeText: {
    fontFamily: FONT_FAMILY.medium,
    fontVariant: ['tabular-nums']
  },
  metaLine: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8
  },
  statusPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 999,
    borderWidth: 1
  },
  statusDot: {
    width: 6,
    height: 6,
    borderRadius: 3
  },
  statusLabel: {
    fontFamily: FONT_FAMILY.semibold
  },
  sourcePill: {
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 999,
    borderWidth: 1
  },
  sourceLabel: {
    fontFamily: FONT_FAMILY.medium
  },
  subLine: {
    fontFamily: FONT_FAMILY.regular
  },
  previewLine: {
    fontFamily: FONT_FAMILY.regular
  },
  outreachBtn: {
    minHeight: 40,
    borderRadius: 999,
    paddingHorizontal: 14,
    alignItems: 'center',
    justifyContent: 'center',
    flexShrink: 0
  },
  callActionBtn: {
    flexDirection: 'row',
    gap: 5
  },
  outreachText: {
    fontFamily: FONT_FAMILY.semibold
  },
  swipeRow: {
    flexDirection: 'row',
    alignItems: 'stretch'
  },
  swipeBtn: {
    width: 78,
    minHeight: 44,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 4,
    paddingHorizontal: 8
  },
  swipeBtnText: {
    fontFamily: FONT_FAMILY.semibold,
    color: '#FFFFFF'
  },
  dealPill: {
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 999,
    borderWidth: 1
  },
  quickActionBar: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 7,
    marginTop: 6
  },
  actionChip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 999,
    borderWidth: 1
  },
  actionChipText: {
    fontFamily: FONT_FAMILY.semibold
  }
});
