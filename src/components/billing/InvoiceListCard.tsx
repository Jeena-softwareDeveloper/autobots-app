import { CheckCircle2, Phone, Send } from 'lucide-react-native';
import React, { useRef } from 'react';
import {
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
import { getStatusPalette, type UnifiedStatusKey } from '../../theme/statusTokens';
import { FONT_FAMILY } from '../../theme/typography';
import { useAppTheme } from '../../theme/useAppTheme';
import type { Invoice, InvoiceStatus } from '../../types/billing.types';
import { formatPaiseToInr } from '../../utils/currency';
import { formatShortDate } from '../../utils/date';

export interface InvoiceListCardProps {
  invoice: Invoice;
  onPress: () => void;
  onPressRemind?: () => void;
  onPressMarkPaid?: () => void;
}

export function getInvoiceDueTiming(
  dueDateIso: string,
  status: InvoiceStatus
): { label: string; statusKey: UnifiedStatusKey } {
  if (status === 'PAID') {
    return { label: 'Active · Paid', statusKey: 'active' };
  }
  if (status === 'CANCELLED') {
    return { label: 'Off · Cancelled', statusKey: 'off' };
  }
  const due = new Date(dueDateIso);
  if (Number.isNaN(due.getTime())) {
    return status === 'OVERDUE'
      ? { label: 'Disconnected · Overdue', statusKey: 'disconnected' }
      : { label: 'Needs attention', statusKey: 'attention' };
  }
  const now = new Date();
  const todayUtc = Date.UTC(now.getFullYear(), now.getMonth(), now.getDate());
  const dueUtc = Date.UTC(due.getUTCFullYear(), due.getUTCMonth(), due.getUTCDate());
  const diffDays = Math.round((todayUtc - dueUtc) / 86400000);

  if (diffDays > 0) {
    return {
      label: `${diffDays}d overdue`,
      statusKey: 'disconnected'
    };
  }
  if (diffDays === 0) {
    return {
      label: 'Due today',
      statusKey: 'attention'
    };
  }
  const daysLeft = Math.abs(diffDays);
  return {
    label: `Due in ${daysLeft}d`,
    statusKey: 'off'
  };
}

export function InvoiceListCard({
  invoice,
  onPress,
  onPressRemind,
  onPressMarkPaid
}: InvoiceListCardProps): React.JSX.Element {
  const { colors, isDark } = useAppTheme();
  const { rf } = useResponsiveScale();
  const swipeRef = useRef<SwipeableMethods>(null);

  const timing = getInvoiceDueTiming(invoice.dueDate, invoice.status);
  const palette = getStatusPalette(timing.statusKey, isDark);
  const isUnpaid = invoice.status !== 'PAID' && invoice.status !== 'CANCELLED';

  const handleCall = (): void => {
    lightTap();
    swipeRef.current?.close();
    if (invoice.lead.contactPhone) {
      void Linking.openURL(`tel:${invoice.lead.contactPhone}`);
    }
  };

  const renderRightActions = (): React.JSX.Element => (
    <View style={styles.swipeRow}>
      <TouchableOpacity
        activeOpacity={0.85}
        onPress={handleCall}
        style={[styles.swipeBtn, { backgroundColor: '#0052CC' }]}
        accessibilityRole="button"
        accessibilityLabel={`Call ${invoice.lead.contactName}`}
      >
        <Phone size={18} strokeWidth={2.1} color="#FFFFFF" />
        <Text style={[styles.swipeBtnText, { fontSize: rf(11.5) }]}>Call</Text>
      </TouchableOpacity>

      {isUnpaid && onPressRemind ? (
        <TouchableOpacity
          activeOpacity={0.85}
          onPress={() => {
            lightTap();
            swipeRef.current?.close();
            onPressRemind();
          }}
          style={[styles.swipeBtn, { backgroundColor: '#D97706' }]}
          accessibilityRole="button"
          accessibilityLabel={`Remind ${invoice.lead.contactName}`}
        >
          <Send size={18} strokeWidth={2.1} color="#FFFFFF" />
          <Text style={[styles.swipeBtnText, { fontSize: rf(11.5) }]}>Remind</Text>
        </TouchableOpacity>
      ) : null}

      {isUnpaid && onPressMarkPaid ? (
        <TouchableOpacity
          activeOpacity={0.85}
          onPress={() => {
            lightTap();
            swipeRef.current?.close();
            onPressMarkPaid();
          }}
          style={[styles.swipeBtn, { backgroundColor: '#16A34A' }]}
          accessibilityRole="button"
          accessibilityLabel={`Mark invoice ${invoice.invoiceNumber} paid`}
        >
          <CheckCircle2 size={18} strokeWidth={2.1} color="#FFFFFF" />
          <Text style={[styles.swipeBtnText, { fontSize: rf(11.5) }]}>Paid</Text>
        </TouchableOpacity>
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
          onPress();
        }}
        style={[
          styles.rowCard,
          {
            backgroundColor: colors.surface,
            borderBottomColor: colors.border
          }
        ]}
        accessibilityRole="button"
      >
        <View style={styles.leftCol}>
          <Text
            numberOfLines={1}
            style={[
              styles.nameText,
              { fontSize: rf(15.5), color: colors.textPrimary }
            ]}
          >
            {invoice.lead.contactName}
          </Text>
          <Text
            numberOfLines={1}
            style={[
              styles.subText,
              { fontSize: rf(12.5), color: colors.textSecondary }
            ]}
          >
            {invoice.invoiceNumber} · Due {formatShortDate(invoice.dueDate)}
          </Text>
        </View>

        <View style={styles.rightCol}>
          <Text
            style={[
              styles.amountText,
              { fontSize: rf(16), color: colors.textPrimary }
            ]}
          >
            {formatPaiseToInr(invoice.totalPaise)}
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
                styles.timingText,
                { fontSize: rf(11.5), color: palette.color }
              ]}
            >
              {timing.label}
            </Text>
          </View>
        </View>
      </TouchableOpacity>
    </ReanimatedSwipeable>
  );
}

const styles = StyleSheet.create({
  rowCard: {
    minHeight: 72,
    paddingHorizontal: 16,
    paddingVertical: 14,
    borderBottomWidth: StyleSheet.hairlineWidth,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 12
  },
  leftCol: {
    flex: 1,
    gap: 4
  },
  nameText: {
    fontFamily: FONT_FAMILY.semibold
  },
  subText: {
    fontFamily: FONT_FAMILY.regular
  },
  rightCol: {
    alignItems: 'flex-end',
    gap: 5,
    flexShrink: 0
  },
  amountText: {
    fontFamily: FONT_FAMILY.bold,
    fontVariant: ['tabular-nums'],
    letterSpacing: -0.2
  },
  timingPill: {
    borderRadius: 999,
    borderWidth: 1,
    paddingHorizontal: 8,
    paddingVertical: 2
  },
  timingText: {
    fontFamily: FONT_FAMILY.semibold
  },
  swipeRow: {
    flexDirection: 'row',
    alignItems: 'stretch'
  },
  swipeBtn: {
    width: 72,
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
