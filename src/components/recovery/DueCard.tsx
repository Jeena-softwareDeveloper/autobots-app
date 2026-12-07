import { CheckCircle2, Phone, Send } from 'lucide-react-native';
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
import { lightTap } from '../../native/haptics';
import { useResponsiveScale } from '../../theme/responsive';
import { getStatusPalette } from '../../theme/statusTokens';
import { FONT_FAMILY } from '../../theme/typography';
import { useAppTheme } from '../../theme/useAppTheme';
import type { RecoveryDueItem } from '../../types/recovery.types';
import { formatPaiseToInr } from '../../utils/currency';
import { formatShortDate } from '../../utils/date';
import { getInvoiceDueTiming } from '../billing/InvoiceListCard';

export interface DueCardProps {
  item: RecoveryDueItem;
  sendingLink?: boolean;
  onPressCard: () => void;
  onPressSendLink: () => void;
  onPressMarkPaid: () => void;
}

export function DueCard({
  item,
  sendingLink = false,
  onPressCard,
  onPressSendLink,
  onPressMarkPaid
}: DueCardProps): React.JSX.Element {
  const { colors, isDark } = useAppTheme();
  const { rf } = useResponsiveScale();
  const swipeRef = useRef<SwipeableMethods>(null);

  const isPaid = item.status === 'PAID';
  const timing = getInvoiceDueTiming(item.dueDate, item.status);
  const palette = getStatusPalette(timing.statusKey, isDark);

  const handleCall = (): void => {
    lightTap();
    swipeRef.current?.close();
    if (item.lead.contactPhone) {
      void Linking.openURL(`tel:${item.lead.contactPhone}`);
    }
  };

  const renderRightActions = (): React.JSX.Element => (
    <View style={styles.swipeRow}>
      <TouchableOpacity
        activeOpacity={0.85}
        onPress={handleCall}
        style={[styles.swipeBtn, { backgroundColor: '#0052CC' }]}
        accessibilityRole="button"
        accessibilityLabel={`Call ${item.lead.contactName}`}
      >
        <Phone size={18} strokeWidth={2.1} color="#FFFFFF" />
        <Text style={[styles.swipeBtnText, { fontSize: rf(11.5) }]}>Call</Text>
      </TouchableOpacity>

      {!isPaid ? (
        <>
          <TouchableOpacity
            activeOpacity={0.85}
            disabled={sendingLink}
            onPress={() => {
              lightTap();
              swipeRef.current?.close();
              onPressSendLink();
            }}
            style={[styles.swipeBtn, { backgroundColor: '#D97706' }]}
            accessibilityRole="button"
            accessibilityLabel={`Send reminder to ${item.lead.contactName}`}
          >
            <Send size={18} strokeWidth={2.1} color="#FFFFFF" />
            <Text style={[styles.swipeBtnText, { fontSize: rf(11.5) }]}>
              Remind
            </Text>
          </TouchableOpacity>

          <TouchableOpacity
            activeOpacity={0.85}
            onPress={() => {
              lightTap();
              swipeRef.current?.close();
              onPressMarkPaid();
            }}
            style={[styles.swipeBtn, { backgroundColor: '#16A34A' }]}
            accessibilityRole="button"
            accessibilityLabel={`Mark ${item.invoiceNumber} paid`}
          >
            <CheckCircle2 size={18} strokeWidth={2.1} color="#FFFFFF" />
            <Text style={[styles.swipeBtnText, { fontSize: rf(11.5) }]}>
              Mark paid
            </Text>
          </TouchableOpacity>
        </>
      ) : null}
    </View>
  );

  return (
    <ReanimatedSwipeable
      ref={swipeRef}
      overshootRight={false}
      renderRightActions={renderRightActions}
    >
      <TouchableOpacity
        activeOpacity={0.78}
        onPress={() => {
          lightTap();
          onPressCard();
        }}
        style={[
          styles.cardRow,
          {
            backgroundColor: colors.surface,
            borderBottomColor: colors.border
          }
        ]}
        accessibilityRole="button"
      >
        <View style={styles.topRow}>
          <View style={styles.leftCol}>
            <Text
              numberOfLines={1}
              style={[
                styles.nameText,
                { fontSize: rf(15.5), color: colors.textPrimary }
              ]}
            >
              {item.lead.contactName}
            </Text>
            <Text
              numberOfLines={1}
              style={[
                styles.metaText,
                { fontSize: rf(12.5), color: colors.textSecondary }
              ]}
            >
              {item.invoiceNumber} · {item.lead.contactPhone}
            </Text>
            <View style={styles.timingRow}>
              <Text
                style={[
                  styles.dueDateText,
                  { fontSize: rf(12), color: colors.textMuted }
                ]}
              >
                Due {formatShortDate(item.dueDate)}
              </Text>
              <View
                style={[
                  styles.timingPill,
                  { backgroundColor: palette.bg, borderColor: palette.border }
                ]}
              >
                <Text
                  numberOfLines={1}
                  style={[
                    styles.timingLabel,
                    { fontSize: rf(11.5), color: palette.color }
                  ]}
                >
                  {timing.label}
                </Text>
              </View>
            </View>
          </View>

          <Text
            style={[
              styles.amountText,
              {
                fontSize: rf(17),
                color: isPaid
                  ? isDark
                    ? '#4ADE80'
                    : '#15803D'
                  : colors.textPrimary
              }
            ]}
          >
            {formatPaiseToInr(item.totalPaise)}
          </Text>
        </View>

        {!isPaid ? (
          <View style={styles.actionsRow}>
            <TouchableOpacity
              activeOpacity={0.78}
              onPress={() => {
                lightTap();
                onPressMarkPaid();
              }}
              style={[
                styles.secondaryActionBtn,
                {
                  backgroundColor: colors.canvas,
                  borderColor: colors.border
                }
              ]}
              accessibilityRole="button"
            >
              <Text
                numberOfLines={1}
                style={[
                  styles.secondaryActionText,
                  { fontSize: rf(13), color: colors.textPrimary }
                ]}
              >
                Mark paid
              </Text>
            </TouchableOpacity>

            <TouchableOpacity
              activeOpacity={0.82}
              disabled={sendingLink}
              onPress={() => {
                lightTap();
                onPressSendLink();
              }}
              style={[
                styles.primaryActionBtn,
                { opacity: sendingLink ? 0.6 : 1 }
              ]}
              accessibilityRole="button"
            >
              {sendingLink ? (
                <ActivityIndicator size="small" color="#FFFFFF" />
              ) : (
                <Text
                  numberOfLines={1}
                  style={[styles.primaryActionText, { fontSize: rf(13) }]}
                >
                  Remind &amp; UPI link
                </Text>
              )}
            </TouchableOpacity>
          </View>
        ) : null}
      </TouchableOpacity>
    </ReanimatedSwipeable>
  );
}

const styles = StyleSheet.create({
  cardRow: {
    paddingHorizontal: 16,
    paddingVertical: 14,
    borderBottomWidth: StyleSheet.hairlineWidth,
    gap: 10
  },
  topRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    justifyContent: 'space-between',
    gap: 12
  },
  leftCol: {
    flex: 1,
    gap: 3
  },
  nameText: {
    fontFamily: FONT_FAMILY.semibold
  },
  metaText: {
    fontFamily: FONT_FAMILY.regular
  },
  timingRow: {
    flexDirection: 'row',
    alignItems: 'center',
    flexWrap: 'wrap',
    gap: 8,
    marginTop: 3
  },
  dueDateText: {
    fontFamily: FONT_FAMILY.regular
  },
  timingPill: {
    borderRadius: 999,
    borderWidth: 1,
    paddingHorizontal: 8,
    paddingVertical: 2
  },
  timingLabel: {
    fontFamily: FONT_FAMILY.semibold
  },
  amountText: {
    fontFamily: FONT_FAMILY.bold,
    fontVariant: ['tabular-nums'],
    letterSpacing: -0.2
  },
  actionsRow: {
    flexDirection: 'row',
    gap: 8
  },
  secondaryActionBtn: {
    flex: 1,
    minHeight: 44,
    borderRadius: 12,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 12
  },
  secondaryActionText: {
    fontFamily: FONT_FAMILY.semibold
  },
  primaryActionBtn: {
    flex: 1.35,
    minHeight: 44,
    borderRadius: 12,
    backgroundColor: '#0052CC',
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 12
  },
  primaryActionText: {
    fontFamily: FONT_FAMILY.semibold,
    color: '#FFFFFF'
  },
  swipeRow: {
    flexDirection: 'row',
    alignItems: 'stretch'
  },
  swipeBtn: {
    width: 76,
    minHeight: 44,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 4
  },
  swipeBtnText: {
    fontFamily: FONT_FAMILY.semibold,
    color: '#FFFFFF'
  }
});
