import React from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { COLORS } from '../../config/theme';
import { lightTap } from '../../native/haptics';
import type { Invoice } from '../../types/billing.types';
import { formatPaiseToInr } from '../../utils/currency';
import { formatShortDate } from '../../utils/date';

export interface InvoiceListCardProps {
  invoice: Invoice;
  onPress: () => void;
}

function resolveStatusDisplay(status: Invoice['status']): {
  label: string;
  colorClass: string;
} {
  switch (status) {
    case 'PAID':
      return { label: 'Paid', colorClass: 'text-success' };
    case 'OVERDUE':
      return { label: 'Overdue', colorClass: 'text-danger' };
    case 'PARTIALLY_PAID':
      return { label: 'Partial', colorClass: 'text-warning' };
    case 'CANCELLED':
      return { label: 'Cancelled', colorClass: 'text-muted' };
    case 'DRAFT':
      return { label: 'Draft', colorClass: 'text-muted' };
    default:
      return { label: 'Sent', colorClass: 'text-primary' };
  }
}

export function InvoiceListCard({
  invoice,
  onPress
}: InvoiceListCardProps): React.JSX.Element {
  const statusInfo = resolveStatusDisplay(invoice.status);

  return (
    <View className="bg-surface">
      <Pressable
        onPress={() => {
          lightTap();
          onPress();
        }}
        android_ripple={{ color: 'rgba(0, 0, 0, 0.06)' }}
        style={({ pressed }) => (pressed ? { opacity: 0.72 } : undefined)}
        className="min-h-[68px] flex-row items-center justify-between px-4 py-3"
        accessibilityRole="button"
      >
        <View className="flex-1 pr-3">
          <Text
            numberOfLines={1}
            style={{ fontSize: 15.5, fontWeight: '500' }}
            className="text-ink"
          >
            {invoice.lead.contactName}
          </Text>
          <Text style={{ fontSize: 12.5 }} className="mt-0.5 text-muted">
            {invoice.invoiceNumber} · {formatShortDate(invoice.dueDate)}
          </Text>
        </View>

        <View className="items-end">
          <Text
            style={{
              fontSize: 15.5,
              fontWeight: '700',
              fontVariant: ['tabular-nums']
            }}
            className="text-ink"
          >
            {formatPaiseToInr(invoice.totalPaise)}
          </Text>
          <Text
            style={{ fontSize: 12, fontWeight: '500' }}
            className={`mt-0.5 ${statusInfo.colorClass}`}
          >
            {statusInfo.label}
          </Text>
        </View>
      </Pressable>
      <View
        style={{
          height: StyleSheet.hairlineWidth,
          backgroundColor: COLORS.border,
          marginLeft: 16
        }}
      />
    </View>
  );
}
