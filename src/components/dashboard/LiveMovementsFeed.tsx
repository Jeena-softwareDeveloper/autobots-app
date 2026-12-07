import { ArrowRight, Bell, MessageSquare } from 'lucide-react-native';
import React from 'react';
import { StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { lightTap } from '../../native/haptics';
import { useResponsiveScale } from '../../theme/responsive';
import { FONT_FAMILY } from '../../theme/typography';
import { useAppTheme } from '../../theme/useAppTheme';
import type {
  ActivityMovementFilter,
  ActivityMovementItem,
  ActivityMovementTarget
} from '../../types/activities.types';
import { formatTimeAgoOrClock } from '../../utils/date';

export interface LiveMovementsFeedProps {
  movements: ActivityMovementItem[];
  filter: ActivityMovementFilter;
  onChangeFilter: (next: ActivityMovementFilter) => void;
  onPressMovement: (target: ActivityMovementTarget) => void;
}

const FILTERS: Array<{ key: ActivityMovementFilter; label: string }> = [
  { key: 'all', label: 'All' },
  { key: 'leads', label: 'Leads' },
  { key: 'dues', label: 'Dues' }
];

export function LiveMovementsFeed({
  movements,
  filter,
  onChangeFilter,
  onPressMovement
}: LiveMovementsFeedProps): React.JSX.Element {
  const { colors, isDark } = useAppTheme();
  const { rf } = useResponsiveScale();

  return (
    <View>
      <View style={styles.headerRow}>
        <Text
          style={[
            styles.headerTitle,
            { fontSize: rf(16), color: colors.textPrimary }
          ]}
        >
          Live Movements
        </Text>

        <View style={styles.filterGroup}>
          {FILTERS.map((opt) => {
            const active = filter === opt.key;
            return (
              <TouchableOpacity
                key={opt.key}
                activeOpacity={0.82}
                onPress={() => {
                  lightTap();
                  onChangeFilter(opt.key);
                }}
                style={[
                  styles.filterPill,
                  {
                    backgroundColor: active
                      ? '#0052CC'
                      : isDark
                        ? colors.elevated
                        : '#F1F5F9',
                    borderColor: active ? '#0052CC' : colors.border
                  }
                ]}
                accessibilityRole="button"
                accessibilityState={{ selected: active }}
              >
                <Text
                  style={[
                    styles.filterPillText,
                    {
                      fontSize: rf(12),
                      color: active
                        ? '#FFFFFF'
                        : isDark
                          ? colors.textSecondary
                          : '#475569'
                    }
                  ]}
                >
                  {opt.label}
                </Text>
              </TouchableOpacity>
            );
          })}
        </View>
      </View>

      {movements.length === 0 ? (
        <View
          style={[
            styles.emptyCard,
            {
              backgroundColor: colors.surface,
              borderColor: colors.border
            }
          ]}
        >
          <Text
            style={[
              styles.emptyText,
              { fontSize: rf(13.5), color: colors.textMuted }
            ]}
          >
            No live bot activity recorded in this category yet.
          </Text>
        </View>
      ) : (
        <View style={styles.listContainer}>
          {movements.map((item) => {
            const relTime = formatTimeAgoOrClock(item.timestampIso);
            const isJustNow = relTime === 'Just now';

            const badgeBg =
              item.kind === 'qualifier'
                ? isDark
                  ? '#052E16'
                  : '#ECFDF5'
                : item.kind === 'closer'
                  ? isDark
                    ? '#1E3A8A'
                    : '#EFF6FF'
                  : isDark
                    ? '#431407'
                    : '#FFF7ED';

            const badgeIcon =
              item.kind === 'qualifier' ? (
                <ArrowRight
                  size={17}
                  strokeWidth={2.1}
                  color={isDark ? '#4ADE80' : '#16A34A'}
                />
              ) : item.kind === 'closer' ? (
                <MessageSquare
                  size={17}
                  strokeWidth={2.1}
                  color={isDark ? '#93C5FD' : '#2563EB'}
                />
              ) : (
                <Bell
                  size={17}
                  strokeWidth={2.1}
                  color={isDark ? '#FB923C' : '#EA580C'}
                />
              );

            return (
              <TouchableOpacity
                key={item.id}
                activeOpacity={0.82}
                onPress={() => {
                  lightTap();
                  onPressMovement(item.target);
                }}
                style={[
                  styles.itemCard,
                  {
                    backgroundColor: colors.surface,
                    borderColor: colors.border
                  }
                ]}
                accessibilityRole="button"
              >
                <View style={[styles.iconCircle, { backgroundColor: badgeBg }]}>
                  {badgeIcon}
                </View>

                <View style={styles.itemBody}>
                  <View style={styles.itemTopRow}>
                    <Text
                      numberOfLines={1}
                      style={[
                        styles.itemTitle,
                        { fontSize: rf(14), color: colors.textPrimary }
                      ]}
                    >
                      {item.title}
                    </Text>
                    <Text
                      style={[
                        styles.itemTime,
                        {
                          fontSize: rf(12),
                          fontFamily: isJustNow
                            ? FONT_FAMILY.semibold
                            : FONT_FAMILY.medium,
                          color: isJustNow
                            ? isDark
                              ? '#4ADE80'
                              : '#16A34A'
                            : colors.textMuted
                        }
                      ]}
                    >
                      {relTime}
                    </Text>
                  </View>

                  <Text
                    numberOfLines={2}
                    style={[
                      styles.itemDescription,
                      {
                        fontSize: rf(13),
                        lineHeight: rf(18.5),
                        color: colors.textSecondary
                      }
                    ]}
                  >
                    {item.description}
                  </Text>
                </View>
              </TouchableOpacity>
            );
          })}
        </View>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  headerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 10,
    paddingHorizontal: 2
  },
  headerTitle: {
    fontFamily: FONT_FAMILY.bold,
    letterSpacing: -0.2
  },
  filterGroup: {
    flexDirection: 'row',
    gap: 6
  },
  filterPill: {
    justifyContent: 'center',
    borderRadius: 999,
    borderWidth: 1,
    paddingHorizontal: 12,
    paddingVertical: 5
  },
  filterPillText: {
    fontFamily: FONT_FAMILY.semibold
  },
  emptyCard: {
    borderRadius: 16,
    borderWidth: 1,
    padding: 18
  },
  emptyText: {
    textAlign: 'center',
    fontFamily: FONT_FAMILY.medium
  },
  listContainer: {
    gap: 10
  },
  itemCard: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    borderRadius: 16,
    borderWidth: 1,
    padding: 14
  },
  iconCircle: {
    width: 38,
    height: 38,
    borderRadius: 19,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 12,
    flexShrink: 0
  },
  itemBody: {
    flex: 1
  },
  itemTopRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 8
  },
  itemTitle: {
    flex: 1,
    fontFamily: FONT_FAMILY.semibold
  },
  itemTime: {
    flexShrink: 0,
    fontVariant: ['tabular-nums']
  },
  itemDescription: {
    marginTop: 4,
    fontFamily: FONT_FAMILY.regular
  }
});
