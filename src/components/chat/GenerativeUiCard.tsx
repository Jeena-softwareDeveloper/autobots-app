import {
  AlertTriangle,
  ArrowUpRight,
  BarChart3,
  Bell,
  CheckCircle2,
  Info,
  Receipt,
  Rocket,
  Sparkles,
  Users,
  Wallet
} from 'lucide-react-native';
import React, { useMemo } from 'react';
import { StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { lightTap } from '../../native/haptics';
import { useResponsiveScale } from '../../theme/responsive';
import { CARD_ELEVATION, DESIGN_TOKENS } from '../../theme/tokens';
import { FONT_FAMILY } from '../../theme/typography';
import { useAppTheme } from '../../theme/useAppTheme';
import type { GenerativeUiRow, GenerativeUiWidgetData } from '../../types/jeenu.types';

export interface GenerativeUiCardProps {
  data: GenerativeUiWidgetData;
  onRunPrompt?: (prompt: string) => void;
  onRowAction?: (row: GenerativeUiRow) => void;
}

// Approvals / consequential actions get the solid primary treatment; fetch & retry stay outlined.
const PRIMARY_ROW_ACTION = /review|approve|confirm|accept|resolve|pay|publish|launch|send|submit/i;

const ROW_ICONS: Record<string, React.ElementType> = {
  sparkles: Sparkles,
  chart: BarChart3,
  users: Users,
  wallet: Wallet,
  receipt: Receipt,
  rocket: Rocket,
  alert: AlertTriangle,
  bell: Bell
};

function clampWords(text: string, maxWords: number): string {
  const words = text.replace(/\s+/g, ' ').trim().split(' ');
  return words.length <= maxWords ? words.join(' ') : `${words.slice(0, maxWords).join(' ')}…`;
}

/** Mirrors the server copy budget so cached or third-party cards can't overflow the layout. */
function fitCardToMobile(data: GenerativeUiWidgetData): GenerativeUiWidgetData {
  return {
    ...data,
    title: clampWords(data.title ?? '', 5),
    blocks: (data.blocks ?? []).map((block) => {
      switch (block.kind) {
        case 'metrics':
          return { ...block, items: block.items.slice(0, 4) };
        case 'bars':
          return { ...block, items: block.items.slice(0, 6) };
        case 'rows':
          return {
            ...block,
            items: block.items.slice(0, 6).map((row) => ({
              ...row,
              ...(row.actionLabel ? { actionLabel: clampWords(row.actionLabel, 2) } : {})
            }))
          };
        case 'callout':
          return {
            ...block,
            text: clampWords(block.text, 15),
            ...(block.actionLabel ? { actionLabel: clampWords(block.actionLabel, 2) } : {})
          };
        default:
          return { ...block, buttons: (block.buttons ?? []).slice(0, 4) };
      }
    })
  };
}

export function GenerativeUiCard({
  data: rawData,
  onRunPrompt,
  onRowAction
}: GenerativeUiCardProps): React.JSX.Element | null {
  const { colors, isDark } = useAppTheme();
  const { rf } = useResponsiveScale();
  const data = useMemo(() => (rawData ? fitCardToMobile(rawData) : null), [rawData]);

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

  const renderRowIcon = (row: { icon?: string; tone?: 'default' | 'success' | 'warning' }) => {
    const Icon = ROW_ICONS[row.icon ?? (row.tone === 'warning' ? 'alert' : 'sparkles')] ?? Sparkles;
    const tColor = resolveToneColors(row.tone);
    const iconColor = row.tone && row.tone !== 'default' ? tColor.text : colors.textPrimary;
    return <Icon size={16} strokeWidth={2.1} color={iconColor} />;
  };

  const hairlineColor = isDark ? '#27272A' : '#E2E8F0';

  if (!data) {
    return null;
  }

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
            numberOfLines={1}
            style={[
              styles.titleText,
              { fontSize: rf(15), color: colors.textPrimary }
            ]}
          >
            {data.title}
          </Text>
          {data.subtitle ? (
            <Text
              numberOfLines={2}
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
          // Short status items without deltas read far better as one dense pulse line.
          const isPulseLine =
            block.items.length >= 2 &&
            block.items.length <= 4 &&
            !block.items.some((it) => it.delta);
          if (isPulseLine) {
            return (
              <View key={`blk-${bIdx}`} style={styles.metricsPulse}>
                {block.items.map((metric, mIdx) => {
                  const tColor = resolveToneColors(metric.tone);
                  const isSuccess = metric.tone === 'success';
                  return (
                    <View key={`m-${mIdx}`} style={styles.metricPulseItem}>
                      {isSuccess ? (
                        <View
                          style={[
                            styles.metricPulsePill,
                            { backgroundColor: tColor.bg }
                          ]}
                        >
                          <Text
                            numberOfLines={1}
                            style={[
                              styles.metricPulsePillText,
                              { color: tColor.text }
                            ]}
                          >
                            {metric.label}
                          </Text>
                        </View>
                      ) : (
                        <>
                          <Text
                            numberOfLines={1}
                            style={[
                              styles.metricPulseValue,
                              {
                                fontSize: rf(12.6),
                                color:
                                  metric.tone === 'warning'
                                    ? tColor.text
                                    : colors.textPrimary
                              }
                            ]}
                          >
                            {metric.value}
                          </Text>
                          <Text
                            numberOfLines={1}
                            style={[
                              styles.metricPulseLabel,
                              { fontSize: rf(12), color: colors.textMuted }
                            ]}
                          >
                            {metric.label}
                          </Text>
                        </>
                      )}
                      {mIdx < block.items.length - 1 ? (
                        <Text
                          style={[
                            styles.metricPulseSep,
                            { color: colors.textMuted }
                          ]}
                        >
                          •
                        </Text>
                      ) : null}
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
            <View
              key={`blk-${bIdx}`}
              style={[
                styles.rowsGroup,
                {
                  backgroundColor: isDark ? colors.elevated : '#F8FAFC',
                  borderColor: colors.border
                }
              ]}
            >
              {block.items.map((row, rIdx) => {
                const hasAction = Boolean(
                  row.actionLabel &&
                    (onRowAction || (row.actionPrompt && onRunPrompt))
                );
                const isPrimaryAction = PRIMARY_ROW_ACTION.test(row.actionLabel ?? '');
                return (
                  <View
                    key={row.id}
                    style={[
                      styles.rowItem,
                      rIdx > 0 && {
                        borderTopWidth: 1,
                        borderTopColor: hairlineColor
                      }
                    ]}
                  >
                    <View
                      style={[
                        styles.rowIconBadge,
                        {
                          backgroundColor: isDark ? '#27272A' : '#E8EDF5',
                          borderColor: colors.border
                        }
                      ]}
                    >
                      {renderRowIcon(row)}
                    </View>

                    <View style={styles.rowCenter}>
                      <Text
                        numberOfLines={1}
                        style={[
                          styles.rowTitle,
                          { fontSize: rf(14), color: colors.textPrimary }
                        ]}
                      >
                        {row.title}
                      </Text>
                      {row.subtitle ? (
                        <Text
                          numberOfLines={1}
                          style={[
                            styles.rowSub,
                            { fontSize: rf(12), color: colors.textSecondary }
                          ]}
                        >
                          {row.subtitle}
                        </Text>
                      ) : null}
                    </View>

                    {row.badge || hasAction ? (
                      <View style={styles.rowRight}>
                        {row.badge ? (
                          <Text
                            numberOfLines={1}
                            style={[
                              styles.rowCaption,
                              { fontSize: rf(11), color: colors.textMuted }
                            ]}
                          >
                            {row.badge}
                          </Text>
                        ) : null}
                        {hasAction ? (
                          <TouchableOpacity
                            activeOpacity={0.82}
                            onPress={() => {
                              lightTap();
                              if (onRowAction) {
                                onRowAction(row);
                                return;
                              }
                              if (row.actionPrompt) {
                                onRunPrompt?.(row.actionPrompt);
                              }
                            }}
                            style={[
                              styles.rowActionPill,
                              isPrimaryAction
                                ? {
                                    backgroundColor: DESIGN_TOKENS.primary,
                                    borderColor: DESIGN_TOKENS.primary
                                  }
                                : {
                                    backgroundColor: isDark
                                      ? colors.surface
                                      : '#FFFFFF',
                                    borderColor: colors.border
                                  }
                            ]}
                            accessibilityRole="button"
                          >
                            <Text
                              numberOfLines={1}
                              style={[
                                styles.rowActionText,
                                {
                                  fontSize: rf(11.6),
                                  color: isPrimaryAction
                                    ? '#FFFFFF'
                                    : isDark
                                      ? '#93C5FD'
                                      : DESIGN_TOKENS.primary
                                }
                              ]}
                            >
                              {row.actionLabel}
                            </Text>
                          </TouchableOpacity>
                        ) : null}
                      </View>
                    ) : null}
                  </View>
                );
              })}
            </View>
          );
        }

        if (block.kind === 'callout') {
          const tColor = resolveToneColors(block.tone ?? 'info');
          const hasAction = Boolean(
            block.actionLabel && block.actionPrompt && onRunPrompt
          );
          const CalloutIcon =
            block.tone === 'success'
              ? CheckCircle2
              : block.tone === 'warning'
                ? AlertTriangle
                : Info;
          return (
            <View
              key={`blk-${bIdx}`}
              style={[
                styles.calloutBanner,
                {
                  backgroundColor: tColor.bg,
                  borderColor: tColor.border
                }
              ]}
            >
              <CalloutIcon size={15} strokeWidth={2.1} color={tColor.text} />
              <Text
                numberOfLines={2}
                style={[
                  styles.calloutText,
                  { fontSize: rf(12.2), color: tColor.text }
                ]}
              >
                {block.text}
              </Text>
              {hasAction ? (
                <TouchableOpacity
                  activeOpacity={0.82}
                  onPress={() => {
                    lightTap();
                    onRunPrompt?.(block.actionPrompt!);
                  }}
                  style={[
                    styles.calloutActionPill,
                    { backgroundColor: tColor.text }
                  ]}
                  accessibilityRole="button"
                >
                  <Text
                    numberOfLines={1}
                    style={[
                      styles.calloutActionText,
                      { fontSize: rf(11.6), color: tColor.bg }
                    ]}
                  >
                    {block.actionLabel}
                  </Text>
                </TouchableOpacity>
              ) : null}
            </View>
          );
        }

        const buttons = block.buttons ?? [];
        const isTwoUp = buttons.length === 2;
        return (
          <View key={`blk-${bIdx}`} style={styles.actionsRow}>
            {buttons.map((btn, btnIdx) => (
              <TouchableOpacity
                key={`act-${btnIdx}`}
                activeOpacity={0.84}
                onPress={() => {
                  lightTap();
                  onRunPrompt?.(btn.prompt);
                }}
                style={[
                  styles.actionBtn,
                  isTwoUp ? styles.actionBtnHalf : styles.actionBtnAuto,
                  btn.primary
                    ? {
                        backgroundColor: DESIGN_TOKENS.primary,
                        borderColor: DESIGN_TOKENS.primary
                      }
                    : {
                        backgroundColor: isDark ? colors.elevated : '#F1F5F9',
                        borderColor: colors.border
                      }
                ]}
                accessibilityRole="button"
              >
                {!btn.primary ? (
                  <ArrowUpRight
                    size={13}
                    strokeWidth={2.2}
                    color={isDark ? '#93C5FD' : colors.textPrimary}
                  />
                ) : null}
                <Text
                  numberOfLines={1}
                  style={[
                    styles.actionBtnText,
                    {
                      fontSize: rf(12.4),
                      color: btn.primary ? '#FFFFFF' : colors.textPrimary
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
    borderRadius: 16,
    borderWidth: 1,
    padding: 13,
    gap: 10
  },
  headerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10
  },
  headerIcon: {
    width: 32,
    height: 32,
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
  metricsPulse: {
    flexDirection: 'row',
    alignItems: 'center',
    flexWrap: 'nowrap'
  },
  metricPulseItem: {
    flexDirection: 'row',
    alignItems: 'center',
    flexShrink: 1,
    gap: 4
  },
  metricPulsePill: {
    borderRadius: 999,
    paddingHorizontal: 8,
    paddingVertical: 2
  },
  metricPulsePillText: {
    fontFamily: FONT_FAMILY.bold,
    fontWeight: '700',
    fontSize: 11.4
  },
  metricPulseValue: {
    fontFamily: FONT_FAMILY.bold,
    fontWeight: '700',
    fontVariant: ['tabular-nums']
  },
  metricPulseLabel: {
    fontFamily: FONT_FAMILY.medium,
    flexShrink: 1
  },
  metricPulseSep: {
    fontFamily: FONT_FAMILY.regular,
    fontSize: 12,
    marginLeft: 4,
    marginRight: 1,
    opacity: 0.6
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
  rowsGroup: {
    borderRadius: 14,
    borderWidth: 1,
    overflow: 'hidden'
  },
  rowItem: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 10,
    paddingHorizontal: 12
  },
  rowIconBadge: {
    width: 36,
    height: 36,
    borderRadius: 10,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center'
  },
  rowCenter: {
    flex: 1,
    paddingHorizontal: 10,
    gap: 2
  },
  rowTitle: {
    fontFamily: FONT_FAMILY.bold,
    fontWeight: '700'
  },
  rowSub: {
    fontFamily: FONT_FAMILY.regular
  },
  rowRight: {
    alignItems: 'flex-end',
    gap: 4,
    flexShrink: 0
  },
  rowCaption: {
    fontFamily: FONT_FAMILY.medium
  },
  rowActionPill: {
    borderRadius: 999,
    borderWidth: 1,
    paddingHorizontal: 11,
    paddingVertical: 5
  },
  rowActionText: {
    fontFamily: FONT_FAMILY.bold,
    fontWeight: '700'
  },
  calloutBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    borderRadius: 12,
    borderWidth: 1,
    paddingVertical: 10,
    paddingHorizontal: 12
  },
  calloutText: {
    flex: 1,
    fontFamily: FONT_FAMILY.medium,
    lineHeight: 17
  },
  calloutActionPill: {
    borderRadius: 999,
    paddingHorizontal: 11,
    paddingVertical: 5,
    flexShrink: 0
  },
  calloutActionText: {
    fontFamily: FONT_FAMILY.bold,
    fontWeight: '700'
  },
  actionsRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 10
  },
  actionBtn: {
    height: 42,
    borderRadius: 12,
    borderWidth: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    paddingHorizontal: 12
  },
  actionBtnHalf: {
    flexGrow: 1,
    flexBasis: 0
  },
  actionBtnAuto: {
    flexGrow: 1,
    flexBasis: '45%'
  },
  actionBtnText: {
    fontFamily: FONT_FAMILY.bold,
    fontWeight: '700'
  }
});
