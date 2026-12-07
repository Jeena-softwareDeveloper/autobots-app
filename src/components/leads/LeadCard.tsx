import { Check, Phone, Send } from 'lucide-react-native';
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
import { BOT_BRAND } from '../../config/brand';
import { lightTap } from '../../native/haptics';
import { useResponsiveScale } from '../../theme/responsive';
import { getStatusPalette, type UnifiedStatusKey } from '../../theme/statusTokens';
import { FONT_FAMILY } from '../../theme/typography';
import { useAppTheme } from '../../theme/useAppTheme';
import type { Lead, LeadStatus } from '../../types/lead.types';
import { formatTimeAgoOrClock } from '../../utils/date';
import { formatDisplayPhone } from '../../utils/phone';

export interface LeadCardProps {
  lead: Lead;
  selected?: boolean;
  selectionMode?: boolean;
  outreachLoading?: boolean;
  whatsappConnected?: boolean;
  onPress: () => void;
  onLongPress?: () => void;
  onPressOutreach?: () => void;
}

const LEAD_STATUS_MAP: Record<
  LeadStatus,
  { statusKey: UnifiedStatusKey; label: string }
> = {
  NEW: { statusKey: 'off', label: 'New' },
  AI_CHATTING: { statusKey: 'active', label: 'Messaged by Jeenu' },
  HOT: { statusKey: 'attention', label: 'Hot' },
  CONVERTED: { statusKey: 'active', label: 'Converted' },
  LOST: { statusKey: 'off', label: 'Off' }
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
  whatsappConnected = true,
  onPress,
  onLongPress,
  onPressOutreach
}: LeadCardProps): React.JSX.Element {
  const { colors, isDark } = useAppTheme();
  const { rf } = useResponsiveScale();
  const swipeRef = useRef<SwipeableMethods>(null);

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
            {BOT_BRAND.name}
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

            {lead.conversation?.lastMessagePreview ? (
              <Text
                numberOfLines={1}
                style={[
                  styles.previewLine,
                  { fontSize: rf(12.5), color: colors.textMuted }
                ]}
              >
                {lead.conversation.lastMessagePreview}
              </Text>
            ) : null}
          </View>

          {!selectionMode && !whatsappConnected ? (
            <TouchableOpacity
              activeOpacity={0.82}
              onPress={handleCall}
              style={[
                styles.outreachBtn,
                styles.callActionBtn,
                { backgroundColor: isDark ? '#052E16' : '#ECFDF5' }
              ]}
              accessibilityRole="button"
              accessibilityLabel={`Call ${lead.contactName}`}
            >
              <Phone size={13} strokeWidth={2.2} color={isDark ? '#4ADE80' : '#16A34A'} />
              <Text
                numberOfLines={1}
                style={[
                  styles.outreachText,
                  {
                    fontSize: rf(12.5),
                    color: isDark ? '#4ADE80' : '#15803D'
                  }
                ]}
              >
                Call
              </Text>
            </TouchableOpacity>
          ) : !selectionMode && onPressOutreach ? (
            <TouchableOpacity
              activeOpacity={0.82}
              disabled={outreachLoading}
              onPress={() => {
                lightTap();
                onPressOutreach();
              }}
              style={[
                styles.outreachBtn,
                { backgroundColor: isDark ? '#1E293B' : '#EFF6FF' }
              ]}
              accessibilityRole="button"
              accessibilityLabel={`Ask ${BOT_BRAND.name} to message ${lead.contactName}`}
            >
              {outreachLoading ? (
                <ActivityIndicator
                  size="small"
                  color={isDark ? '#93C5FD' : '#0052CC'}
                />
              ) : (
                <Text
                  numberOfLines={1}
                  style={[
                    styles.outreachText,
                    {
                      fontSize: rf(12.5),
                      color: isDark ? '#93C5FD' : '#0052CC'
                    }
                  ]}
                >
                  Ask {BOT_BRAND.name}
                </Text>
              )}
            </TouchableOpacity>
          ) : null}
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
  }
});
