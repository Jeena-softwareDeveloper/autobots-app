import React from 'react';
import {
  ActivityIndicator,
  Pressable,
  StyleSheet,
  Text,
  View
} from 'react-native';
import { COLORS } from '../../config/theme';
import { lightTap } from '../../native/haptics';
import type { RecoveryDueItem } from '../../types/recovery.types';
import { formatPaiseToInr } from '../../utils/currency';
import { formatShortDate } from '../../utils/date';
import { formatDisplayPhone } from '../../utils/phone';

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
  const isPaid = item.status === 'PAID';
  const isOverdue = item.status === 'OVERDUE';

  return (
    <View className="bg-surface">
      <Pressable
        onPress={onPressCard}
        android_ripple={{ color: 'rgba(0, 0, 0, 0.06)' }}
        style={({ pressed }) => (pressed ? { opacity: 0.72 } : undefined)}
        className="px-4 py-3.5"
        accessibilityRole="button"
      >
        <View className="flex-row items-start justify-between">
          <View className="flex-1 pr-3">
            <Text
              numberOfLines={1}
              style={{ fontSize: 15.5, fontWeight: '500' }}
              className="text-ink"
            >
              {item.lead.contactName}
            </Text>
            <Text style={{ fontSize: 12.5 }} className="mt-0.5 text-secondary">
              {item.invoiceNumber} · {formatDisplayPhone(item.lead.contactPhone)}
            </Text>
            <Text style={{ fontSize: 12 }} className="mt-0.5 text-muted">
              Due {formatShortDate(item.dueDate)}
            </Text>
          </View>

          <View className="items-end">
            <Text
              style={{
                fontSize: 16,
                fontWeight: '700',
                fontVariant: ['tabular-nums']
              }}
              className={
                isOverdue ? 'text-danger' : isPaid ? 'text-success' : 'text-ink'
              }
            >
              {formatPaiseToInr(item.totalPaise)}
            </Text>
            <Text
              style={{ fontSize: 12, fontWeight: '500' }}
              className={`mt-0.5 ${
                isOverdue
                  ? 'text-danger'
                  : isPaid
                    ? 'text-success'
                    : 'text-secondary'
              }`}
            >
              {isPaid ? 'Paid' : isOverdue ? 'Overdue' : 'Pending'}
            </Text>
          </View>
        </View>

        {!isPaid ? (
          <View className="mt-2.5 flex-row justify-end gap-2">
            <Pressable
              onPress={() => {
                lightTap();
                onPressMarkPaid();
              }}
              android_ripple={{ color: 'rgba(0, 0, 0, 0.06)' }}
              style={({ pressed }) => (pressed ? { opacity: 0.72 } : undefined)}
              className="min-h-[36px] justify-center rounded-full border border-border px-3.5"
              accessibilityRole="button"
            >
              <Text
                style={{ fontSize: 12.5, fontWeight: '500' }}
                className="text-secondary"
              >
                Mark paid
              </Text>
            </Pressable>

            <Pressable
              onPress={() => {
                lightTap();
                onPressSendLink();
              }}
              disabled={sendingLink}
              android_ripple={{ color: 'rgba(0, 128, 105, 0.14)' }}
              style={({ pressed }) => (pressed ? { opacity: 0.72 } : undefined)}
              className="min-h-[36px] min-w-[92px] items-center justify-center rounded-full border border-primary/35 px-3.5"
              accessibilityRole="button"
            >
              {sendingLink ? (
                <ActivityIndicator size="small" color={COLORS.primary} />
              ) : (
                <Text
                  style={{ fontSize: 12.5, fontWeight: '600' }}
                  className="text-primary"
                >
                  Send UPI
                </Text>
              )}
            </Pressable>
          </View>
        ) : null}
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
