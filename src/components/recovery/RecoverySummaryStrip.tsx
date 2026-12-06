import React from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { COLORS } from '../../config/theme';
import type { RecoverySummary } from '../../types/recovery.types';
import { formatPaiseToInr } from '../../utils/currency';

export interface RecoverySummaryStripProps {
  summary?: RecoverySummary;
}

export function RecoverySummaryStrip({
  summary
}: RecoverySummaryStripProps): React.JSX.Element {
  return (
    <View
      style={{
        borderBottomWidth: StyleSheet.hairlineWidth,
        borderBottomColor: COLORS.border
      }}
      className="flex-row bg-surface"
    >
      <View className="flex-1 px-3.5 py-3.5">
        <Text style={{ fontSize: 12 }} className="text-muted">
          Collected today
        </Text>
        <Text
          style={{
            fontSize: 17,
            fontWeight: '700',
            fontVariant: ['tabular-nums'],
            letterSpacing: -0.3
          }}
          className="mt-1 text-success"
        >
          {formatPaiseToInr(summary?.collectedTodayPaise ?? '0')}
        </Text>
      </View>

      <View
        style={{ width: StyleSheet.hairlineWidth, backgroundColor: COLORS.border }}
      />

      <View className="flex-1 px-3.5 py-3.5">
        <Text style={{ fontSize: 12 }} className="text-muted">
          Due today
        </Text>
        <Text
          style={{
            fontSize: 17,
            fontWeight: '700',
            fontVariant: ['tabular-nums'],
            letterSpacing: -0.3
          }}
          className="mt-1 text-ink"
        >
          {formatPaiseToInr(summary?.dueTodayPaise ?? '0')}
        </Text>
      </View>

      <View
        style={{ width: StyleSheet.hairlineWidth, backgroundColor: COLORS.border }}
      />

      <View className="flex-1 px-3.5 py-3.5">
        <Text style={{ fontSize: 12 }} className="text-muted">
          Overdue ({summary?.overdueCount ?? 0})
        </Text>
        <Text
          style={{
            fontSize: 17,
            fontWeight: '700',
            fontVariant: ['tabular-nums'],
            letterSpacing: -0.3
          }}
          className="mt-1 text-danger"
        >
          {formatPaiseToInr(summary?.overdueTotalPaise ?? '0')}
        </Text>
      </View>
    </View>
  );
}
