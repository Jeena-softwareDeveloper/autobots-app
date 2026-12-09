import { AlertTriangle, CheckCircle2, Info, Sparkles } from 'lucide-react-native';
import React from 'react';
import { StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { lightTap } from '../../native/haptics';
import { useResponsiveScale } from '../../theme/responsive';
import { CARD_ELEVATION, DESIGN_TOKENS } from '../../theme/tokens';
import { FONT_FAMILY } from '../../theme/typography';
import { useAppTheme } from '../../theme/useAppTheme';
import type { GenerativeUiWidgetData } from '../../types/jeenu.types';

export interface GenerativeUiCardProps {
  data: GenerativeUiWidgetData;
  onRunPrompt?: (prompt: string) => void;
}

export function GenerativeUiCard({
  data,
  onRunPrompt
}: GenerativeUiCardProps): React.JSX.Element {
  const { colors, isDark } = useAppTheme();
  const { rf } = useResponsiveScale();

  const resolveToneColors = (tone?: 'default' | 'success' | 'warning' | 'info') => {
    if (tone === 'success') {
      return {
        bg: isDark ? '#052E16' : '#DCFCE7',
        border: isDark ? '#166534' : '#BBF7D0',
        text: isDark ? '#4ADE80' : '#15803D'
      };
    }
    if (tone === 'warning') {
      return {
        bg: isDark ? '#451A03' : '#FEF3C7',
        border: isDark ? '#B45309' : '#FDE68A',
        text: isDark ? '#FCD34D' : '#B45309'
      };
    }
    if (tone === 'info') {
      return {
        bg: isDark ? '#172554' : '#EFF6FF',
        border: isDark ? '#1E40AF' : '#BFDBFE',
        text: isDark ? '#93C5FD' : '#1D4ED8'
      };
    }
    return {
      bg: isDark ? '#27272A' : '#F1F5F9',
      border: colors.border,
      text: colors.textSecondary
    };
  };

  const ROW_ICONS: Record<string, React.ElementType> = {
    sparkles: Sparkles,
    chart: Sparkles,
    users: Sparkles,
    wallet: Sparkles,
    receipt: Sparkles,
    rocket: Sparkles,
    alert: AlertTriangle,
    bell: Sparkles
  };

  const renderRowIcon = (
    row: { icon?: string; tone?: 'default' | 'success' | 'warning' },
    tColor: ReturnType<typeof resolveToneColors>
  ) => {
    const Icon = ROW_ICONS[row.icon ?? (row.tone === 'success' ? 'alert' : 'sparkles')];
    const toneColor =
      row.tone === 'success'
        ? tColor.text
        : row.tone === 'warning'
          ? tColor.text
          : colors.textPrimary;
    return <Icon size={15} strokeWidth={2.2} color={toneColor} />;
  };

  return (
    <View
      style={[
        CARD_ELEVATION,
        styles.card,
        {
          backgroundColor: colors.surface,
          borderColor: colors.border
        }
      ]}
    >
      <View style={styles.headerRow}>
        <View
          style={[
            styles.headerIcon,
            { backgroundColor: isDark ? '#1E1B4B' : '#EEF2FF' }
          ]}
        >
          <Sparkles size={15} strokeWidth={2.2} color={isDark ? '#A5B4FC' : '#4F46E5'} />
        </View>
        <View style={styles.flexOne}>
          <Text
            style={[
              styles.titleText,
              { fontSize: rf(15), color: colors.textPrimary }
            ]}
          >
            {data.title}
          </Text>
          {data.subtitle ? (
            <Text
              style={[
                styles.subText,
                { fontSize: rf(12.2), color: colors.textSecondary }
              ]}
            >
              {data.subtitle}
            </Text>
          ) : null}
        </View>
      </View>

      {data.blocks.map((block, bIdx) => {
        if (block.kind === 'metrics') {
          const isCompact =
            block.items.length <= 4 &&
            !block.items.some((it) => it.delta);
          if (isCompact) {
            return (
              <View key={`blk-${bIdx}`} style={styles.metricsPulse}>
                {block.items.map((metric, mIdx) => {
                  const tColor = resolveToneColors(metric.tone);
                  const isSuccess = metric.tone === 'success';
                  return (
                    <View key={`m-${mIdx}`} style={styles.metricPulseItem}>
                      {mIdx > 0 && <Text style={styles.metricPulseSep}>•</Text>}
                      {isSuccess ? (
                        <View style={[styles.metricPulsePill, { backgroundColor: tColor.bg }]}>
                          <Text style={[styles.metricPulsePillText, { color: tColor.text }]}>
                            {metric.label}
                          </Text>
                        </View>
                      ) : null}
                      <Text
                        style={[styles.metricPulseValue, { color: isSuccess ? tColor.text : colors.textPrimary }]}
                      >
                        {metric.value}
                      </Text>
                      {!isSuccess && (
                        <Text style={[styles.metricPulseLabel, { color: colors.textMuted }]}>
                          {metric.label}
                        </Text>
                      )}
                    </View>
                  );
                })}
              </View>
            );
          }
          return (
            <View key={`blk-${bIdx}`} style={styles.metricsGrid}>
              {block.items.map((metric, mIdx) => {
                const tColor = resolveToneColors(metric.tone);
                return (
                  <View
                    key={`m-${mIdx}`}
                    style={[
                      styles.metricTile,
                      {
                        backgroundColor: isDark ? colors.elevated : '#F8FAFC',
                        borderColor: colors.border
                      }
                    ]}
                  >
                    <Text
                      numberOfLines={1}
                      style={[
                        styles.metricLabel,
                        { fontSize: rf(11.3), color: colors.textMuted }
                      ]}
                    >
                      {metric.label}
                    </Text>
                    <Text
                      numberOfLines={1}
                      style={[
                        styles.metricValue,
                        {
                          fontSize: rf(17.5),
                          color:
                            metric.tone && metric.tone !== 'default'
                              ? tColor.text
                              : colors.textPrimary
                        }
                      ]}
                    >
                      {metric.value}
                    </Text>
                    {metric.delta ? (
                      <Text
                        numberOfLines={1}
                        style={[
                          styles.metricDelta,
                          { fontSize: rf(11), color: tColor.text }
                        ]}
                      >
                        {metric.delta}
                      </Text>
                    ) : null}
                  </View>
                );
              })}
            </View>
          );
        }

        if (block.kind === 'bars') {
          const maxVal = Math.max(
            1,
            ...block.items.map((it) => (Number.isFinite(it.value) ? Math.abs(it.value) : 0))
          );
          return (
            <View
              key={`blk-${bIdx}`}
              style={[
                styles.barsBox,
                {
                  backgroundColor: isDark ? colors.elevated : '#F8FAFC',
                  borderColor: colors.border
                }
              ]}
            >
              {block.items.map((bar, barIdx) => {
                const ratio = Math.max(
                  0.06,
                  Math.min(1, (Number.isFinite(bar.value) ? Math.abs(bar.value) : 0) / maxVal)
                );
                return (
                  <View key={`bar-${barIdx}`} style={styles.barRow}>
                    <View style={styles.barLabelRow}>
                      <Text
                        numberOfLines={1}
                        style={[
                          styles.barLabel,
                          { fontSize: rf(12.2), color: colors.textPrimary }
                        ]}
                      >
                        {bar.label}
                      </Text>
                      <Text
                        style={[
                          styles.barDisplayVal,
                          { fontSize: rf(12.2), color: colors.textSecondary }
                        ]}
                      >
                        {bar.displayValue}
                      </Text>
                    </View>
                    <View
                      style={[
                        styles.barTrack,
                        { backgroundColor: isDark ? '#27272A' : '#E2E8F0' }
                      ]}
                    >
                      <View
                        style={[
                          styles.barFill,
                          {
                            width: `${Math.round(ratio * 100)}%`,
                            backgroundColor: DESIGN_TOKENS.primary
                          }
                        ]}
                      />
                    </View>
                  </View>
                );
              })}
            </View>
          );
        }

        if (block.kind === 'rows') {
          return (
            <View key={`blk-${bIdx}`} style={styles.rowsWrap}>
              {block.items.map((row) => {
                const tColor = resolveToneColors(row.tone);
                return (
                  <View
                    key={row.id}
                    style={[
                      styles.rowCard,
                      {
                        backgroundColor: isDark ? colors.elevated : '#F8FAFC',
                        borderColor: colors.border
                      }
                    ]}
                  >
                    <View style={styles.rowTop}>
                      <View style={styles.flexOne}>
                        <Text
                          numberOfLines={2}
                          style={[
                            styles.rowTitle,
                            { fontSize: rf(13.2), color: colors.textPrimary }
                          ]}
                        >
                          {row.title}
                        </Text>
                        {row.subtitle ? (
                          <Text
                            numberOfLines={2}
                            style={[
                              styles.rowSub,
                              { fontSize: rf(11.8), color: colors.textSecondary }
                            ]}
                          >
                            {row.subtitle}
                          </Text>
                        ) : null}
                      </View>
                      {row.badge ? (
                        <View
                          style={[
                            styles.rowBadge,
                            { backgroundColor: tColor.bg }
                          ]}
                        >
                          <Text style={[styles.rowBadgeText, { color: tColor.text }]}>
                            {row.badge}
                          </Text>
                        </View>
                      ) : null}
                    </View>
                    {row.actionLabel && row.actionPrompt && onRunPrompt ? (
                      <TouchableOpacity
                        activeOpacity={0.82}
                        onPress={() => {
                          lightTap();
                          onRunPrompt(row.actionPrompt!);
                        }}
                        style={[
                          styles.rowActionBtn,
                          {
                            backgroundColor: isDark ? '#172554' : '#EFF6FF',
                            borderColor: isDark ? '#1E3A8A' : '#BFDBFE'
                          }
                        ]}
                        accessibilityRole="button"
                      >
                        <Text
                          style={[
                            styles.rowActionText,
                            {
                              fontSize: rf(11.8),
                              color: isDark ? '#93C5FD' : DESIGN_TOKENS.primary
                            }
                          ]}
                        >
                          {row.actionLabel}
                        </Text>
                      </TouchableOpacity>
                    ) : null}
                  </View>
                );
              })}
            </View>
          );
        }

        if (block.kind === 'callout') {
          const tColor = resolveToneColors(block.tone ?? 'info');
          return (
            <View
              key={`blk-${bIdx}`}
              style={[
                styles.calloutBox,
                {
                  backgroundColor: tColor.bg,
                  borderColor: tColor.border
                }
              ]}
            >
              <Info size={15} strokeWidth={2.1} color={tColor.text} />
              <Text
                style={[
                  styles.calloutText,
                  { fontSize: rf(12.5), color: tColor.text }
                ]}
              >
                {block.text}
              </Text>
            </View>
          );
        }

        return (
          <View key={`blk-${bIdx}`} style={styles.actionsWrap}>
            {block.buttons.map((btn, btnIdx) => (
              <TouchableOpacity
                key={`act-${btnIdx}`}
                activeOpacity={0.84}
                onPress={() => {
                  lightTap();
                  onRunPrompt?.(btn.prompt);
                }}
                style={[
                  styles.actionChip,
                  btn.primary
                    ? {
                        backgroundColor: DESIGN_TOKENS.primary,
                        borderColor: DESIGN_TOKENS.primary
                      }
                    : {
                        backgroundColor: isDark ? '#172554' : '#EFF6FF',
                        borderColor: isDark ? '#1E3A8A' : '#BFDBFE'
                      }
                ]}
                accessibilityRole="button"
              >
                <Text
                  style={[
                    styles.actionChipText,
                    {
                      fontSize: rf(12.4),
                      color: btn.primary
                        ? '#FFFFFF'
                        : isDark
                          ? '#93C5FD'
                          : DESIGN_TOKENS.primary
                    }
                  ]}
                >
                  {btn.label}
                </Text>
              </TouchableOpacity>
            ))}
          </View>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  flexOne: {
    flex: 1
  },
  card: {
    borderRadius: 18,
    borderWidth: 1,
    padding: 14,
    gap: 12
  },
  headerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10
  },
  headerIcon: {
    width: 34,
    height: 34,
    borderRadius: 10,
    alignItems: 'center',
    justifyContent: 'center'
  },
  titleText: {
    fontFamily: FONT_FAMILY.bold,
    fontWeight: '700'
  },
  subText: {
    marginTop: 1,
    fontFamily: FONT_FAMILY.regular
  },
  metricsGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8
  },
  metricTile: {
    width: '48.5%',
    borderRadius: 12,
    borderWidth: 1,
    padding: 10,
    gap: 2
  },
  metricLabel: {
    fontFamily: FONT_FAMILY.medium
  },
  metricValue: {
    fontFamily: FONT_FAMILY.bold,
    fontWeight: '700',
    fontVariant: ['tabular-nums']
  },
  metricDelta: {
    fontFamily: FONT_FAMILY.semibold
  },
  barsBox: {
    borderRadius: 12,
    borderWidth: 1,
    padding: 11,
    gap: 9
  },
  barRow: {
    gap: 4
  },
  barLabelRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 8
  },
  barLabel: {
    flex: 1,
    fontFamily: FONT_FAMILY.medium
  },
  barDisplayVal: {
    fontFamily: FONT_FAMILY.bold,
    fontVariant: ['tabular-nums']
  },
  barTrack: {
    height: 7,
    borderRadius: 999,
    overflow: 'hidden'
  },
  barFill: {
    height: '100%',
    borderRadius: 999
  },
  rowsWrap: {
    gap: 8
  },
  rowCard: {
    borderRadius: 12,
    borderWidth: 1,
    padding: 10,
    gap: 7
  },
  rowTop: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    justifyContent: 'space-between',
    gap: 8
  },
  rowTitle: {
    fontFamily: FONT_FAMILY.semibold
  },
  rowSub: {
    marginTop: 1,
    fontFamily: FONT_FAMILY.regular
  },
  rowBadge: {
    borderRadius: 999,
    paddingHorizontal: 8,
    paddingVertical: 2
  },
  rowBadgeText: {
    fontFamily: FONT_FAMILY.bold,
    fontSize: 10.8
  },
  rowActionBtn: {
    alignSelf: 'flex-start',
    borderRadius: 8,
    borderWidth: 1,
    paddingHorizontal: 10,
    paddingVertical: 5
  },
  rowActionText: {
    fontFamily: FONT_FAMILY.semibold
  },
  calloutBox: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 8,
    borderRadius: 12,
    borderWidth: 1,
    padding: 11
  },
  calloutText: {
    flex: 1,
    fontFamily: FONT_FAMILY.medium,
    lineHeight: 18
  },
  actionsWrap: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8
  },
  actionChip: {
    borderRadius: 999,
    borderWidth: 1,
    paddingHorizontal: 12,
    paddingVertical: 8
  },
  actionChipText: {
    fontFamily: FONT_FAMILY.bold
  }
});
