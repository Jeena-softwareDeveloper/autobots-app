import { ChevronRight, Zap } from 'lucide-react-native';
import React from 'react';
import { StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { lightTap } from '../../native/haptics';
import { useResponsiveScale } from '../../theme/responsive';
import { FONT_FAMILY } from '../../theme/typography';
import { useAppTheme } from '../../theme/useAppTheme';

export interface AutomationsBarProps {
  runningCount: number;
  totalCount: number;
  actionsToday: number;
  setupPendingCount: number;
  onPress: () => void;
}

/** Slim always-visible strip above the chat; opens the full automations panel. */
export function AutomationsBar({
  runningCount,
  totalCount,
  actionsToday,
  setupPendingCount,
  onPress
}: AutomationsBarProps): React.JSX.Element | null {
  const { colors, isDark } = useAppTheme();
  const { rf } = useResponsiveScale();
  if (totalCount === 0) return null;

  return (
    <TouchableOpacity
      activeOpacity={0.82}
      onPress={() => {
        lightTap();
        onPress();
      }}
      style={[
        styles.bar,
        { backgroundColor: isDark ? colors.elevated : '#F8FAFF', borderColor: isDark ? colors.border : '#DBEAFE' }
      ]}
      accessibilityRole="button"
      accessibilityLabel="Open your automations"
    >
      <View style={[styles.iconWrap, { backgroundColor: runningCount > 0 ? '#DCFCE7' : '#FEF3C7' }]}>
        <Zap size={13} strokeWidth={2.4} color={runningCount > 0 ? '#16A34A' : '#D97706'} />
      </View>
      <Text numberOfLines={1} style={[styles.text, { fontSize: rf(12.5), color: colors.textPrimary }]}>
        {runningCount} of {totalCount} automations running
        <Text style={{ color: colors.textSecondary }}>{` · ${actionsToday} actions today`}</Text>
      </Text>
      {setupPendingCount > 0 ? (
        <View style={styles.setupBadge}>
          <Text style={[styles.setupText, { fontSize: rf(10.5) }]}>{setupPendingCount} to set up</Text>
        </View>
      ) : null}
      <ChevronRight size={15} color={colors.textMuted} />
    </TouchableOpacity>
  );
}

const styles = StyleSheet.create({
  bar: {
    marginHorizontal: 12,
    marginTop: 6,
    marginBottom: 2,
    borderRadius: 12,
    borderWidth: 1,
    paddingHorizontal: 10,
    paddingVertical: 8,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8
  },
  iconWrap: {
    width: 24,
    height: 24,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center'
  },
  text: {
    flex: 1,
    fontFamily: FONT_FAMILY.semibold
  },
  setupBadge: {
    backgroundColor: '#FEF3C7',
    borderRadius: 999,
    paddingHorizontal: 7,
    paddingVertical: 2
  },
  setupText: {
    fontFamily: FONT_FAMILY.semibold,
    color: '#B45309'
  }
});
