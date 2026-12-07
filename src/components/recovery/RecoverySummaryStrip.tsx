import React from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { useResponsiveScale } from '../../theme/responsive';
import { getStatusPalette } from '../../theme/statusTokens';
import { FONT_FAMILY } from '../../theme/typography';
import { useAppTheme } from '../../theme/useAppTheme';
import type { RecoverySummary } from '../../types/recovery.types';
import { formatPaiseToInr } from '../../utils/currency';

export interface RecoverySummaryStripProps {
  summary?: RecoverySummary;
}

export function RecoverySummaryStrip({
  summary
}: RecoverySummaryStripProps): React.JSX.Element {
  const { colors, isDark } = useAppTheme();
  const { rf } = useResponsiveScale();
  const overduePalette = getStatusPalette('disconnected', isDark);
  const activePalette = getStatusPalette('active', isDark);

  const overdueCount = summary?.overdueCount ?? 0;

  return (
    <View
      style={[
        styles.wrapper,
        {
          backgroundColor: colors.surface,
          borderBottomColor: colors.border
        }
      ]}
    >
      <View
        style={[
          styles.heroOverdueBox,
          {
            backgroundColor: overduePalette.bg,
            borderColor: overduePalette.border
          }
        ]}
      >
        <Text
          style={[
            styles.heroLabel,
            { fontSize: rf(12.5), color: overduePalette.color }
          ]}
        >
          Total Overdue ({overdueCount} {overdueCount === 1 ? 'invoice' : 'invoices'})
        </Text>
        <Text
          style={[
            styles.heroAmount,
            { fontSize: rf(30), color: overduePalette.dotColor }
          ]}
        >
          {formatPaiseToInr(summary?.overdueTotalPaise ?? '0')}
        </Text>
      </View>

      <View
        style={[
          styles.subStatsRow,
          {
            borderTopColor: colors.border
          }
        ]}
      >
        <View style={styles.subStatCol}>
          <Text
            style={[
              styles.subLabel,
              { fontSize: rf(12), color: colors.textMuted }
            ]}
          >
            Collected today
          </Text>
          <Text
            style={[
              styles.subValue,
              { fontSize: rf(16), color: activePalette.color }
            ]}
          >
            {formatPaiseToInr(summary?.collectedTodayPaise ?? '0')}
          </Text>
        </View>

        <View style={[styles.vDivider, { backgroundColor: colors.border }]} />

        <View style={styles.subStatCol}>
          <Text
            style={[
              styles.subLabel,
              { fontSize: rf(12), color: colors.textMuted }
            ]}
          >
            Due today
          </Text>
          <Text
            style={[
              styles.subValue,
              { fontSize: rf(16), color: colors.textPrimary }
            ]}
          >
            {formatPaiseToInr(summary?.dueTodayPaise ?? '0')}
          </Text>
        </View>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  wrapper: {
    borderBottomWidth: 1,
    paddingHorizontal: 14,
    paddingTop: 12,
    paddingBottom: 8,
    gap: 10
  },
  heroOverdueBox: {
    borderRadius: 16,
    borderWidth: 1,
    paddingHorizontal: 16,
    paddingVertical: 14,
    gap: 4
  },
  heroLabel: {
    fontFamily: FONT_FAMILY.semibold
  },
  heroAmount: {
    fontFamily: FONT_FAMILY.bold,
    fontVariant: ['tabular-nums'],
    letterSpacing: -0.6
  },
  subStatsRow: {
    flexDirection: 'row',
    alignItems: 'center',
    borderTopWidth: StyleSheet.hairlineWidth,
    paddingTop: 8
  },
  subStatCol: {
    flex: 1,
    gap: 2,
    paddingHorizontal: 6
  },
  vDivider: {
    width: StyleSheet.hairlineWidth,
    height: 34
  },
  subLabel: {
    fontFamily: FONT_FAMILY.medium
  },
  subValue: {
    fontFamily: FONT_FAMILY.bold,
    fontVariant: ['tabular-nums']
  }
});
