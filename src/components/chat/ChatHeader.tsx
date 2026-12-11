import { Bell, Eraser, ListChecks } from 'lucide-react-native';
import React from 'react';
import { StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import Svg, { Line } from 'react-native-svg';
import { lightTap } from '../../native/haptics';
import { useResponsiveScale } from '../../theme/responsive';
import { DESIGN_TOKENS } from '../../theme/tokens';
import { FONT_FAMILY } from '../../theme/typography';
import { useAppTheme } from '../../theme/useAppTheme';

export type ChatHeaderTab = 'ai' | 'apps';

export interface ChatHeaderProps {
  activeTab: ChatHeaderTab;
  onSelectTab: (tab: ChatHeaderTab) => void;
  onPressMenu: () => void;
  onPressNotifications: () => void;
  onPressTasksHub?: () => void;
  /** Clears today's chat bubbles; schedules and pending approvals are kept. */
  onPressClearChat?: () => void;
  hasNotificationDot?: boolean;
  pendingFlowsCount?: number;
}

export function ChatHeader({
  activeTab,
  onSelectTab,
  onPressMenu,
  onPressNotifications,
  onPressTasksHub,
  onPressClearChat,
  hasNotificationDot = false,
  pendingFlowsCount = 0
}: ChatHeaderProps): React.JSX.Element {
  const { colors, isDark } = useAppTheme();
  const { rf } = useResponsiveScale();

  const tabs: Array<{ key: ChatHeaderTab; label: string }> = [
    { key: 'ai', label: 'AI' },
    { key: 'apps', label: 'Apps' }
  ];

  return (
    <View
      style={[
        styles.headerOuter,
        {
          paddingTop: 10,
          backgroundColor: colors.canvas
        }
      ]}
    >
      <TouchableOpacity
        activeOpacity={0.78}
        hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
        onPress={() => {
          lightTap();
          onPressMenu();
        }}
        style={[
          styles.circleIconBtn,
          {
            backgroundColor: colors.surface,
            borderColor: colors.border
          }
        ]}
        accessibilityRole="button"
        accessibilityLabel="Open navigation menu"
      >
        <Svg width={18} height={14} viewBox="0 0 18 14">
          <Line
            x1="2"
            y1="4"
            x2="16"
            y2="4"
            stroke={colors.textPrimary}
            strokeWidth={2}
            strokeLinecap="round"
          />
          <Line
            x1="2"
            y1="10"
            x2="16"
            y2="10"
            stroke={colors.textPrimary}
            strokeWidth={2}
            strokeLinecap="round"
          />
        </Svg>
      </TouchableOpacity>

      <View
        style={[
          styles.centerTabsRow,
          {
            backgroundColor: isDark ? colors.elevated : '#F1F5F9',
            borderColor: colors.border
          }
        ]}
      >
        {tabs.map((tab) => {
          const active = activeTab === tab.key;
          return (
            <TouchableOpacity
              key={tab.key}
              activeOpacity={0.78}
              onPress={() => {
                lightTap();
                onSelectTab(tab.key);
              }}
              style={[
                styles.centerTabBtn,
                active && {
                  backgroundColor: isDark ? '#3F3F46' : '#FFFFFF'
                }
              ]}
              accessibilityRole="tab"
              accessibilityState={{ selected: active }}
            >
              <Text
                style={[
                  styles.centerTabText,
                  {
                    fontSize: rf(13.5),
                    color: active ? colors.textPrimary : colors.textMuted,
                    fontFamily: active ? FONT_FAMILY.bold : FONT_FAMILY.semibold,
                    fontWeight: active ? '700' : '600'
                  }
                ]}
              >
                {tab.label}
              </Text>
            </TouchableOpacity>
          );
        })}
      </View>

      <View style={styles.rightCluster}>
        {onPressClearChat ? (
          <TouchableOpacity
            activeOpacity={0.78}
            hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
            onPress={() => {
              lightTap();
              onPressClearChat();
            }}
            style={[styles.circleIconBtn, { backgroundColor: colors.surface, borderColor: colors.border }]}
            accessibilityRole="button"
            accessibilityLabel="Clear chat"
          >
            <Eraser size={17} strokeWidth={2} color={colors.textPrimary} />
          </TouchableOpacity>
        ) : null}

        {onPressTasksHub ? (
          <TouchableOpacity
            activeOpacity={0.78}
            hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
            onPress={() => {
              lightTap();
              onPressTasksHub();
            }}
            style={[
              styles.circleIconBtn,
              {
                backgroundColor: colors.surface,
                borderColor: colors.border
              }
            ]}
            accessibilityRole="button"
            accessibilityLabel={
              pendingFlowsCount > 0
                ? `${pendingFlowsCount} pending flows`
                : 'AI Tasks Hub'
            }
          >
            <ListChecks size={17} strokeWidth={2} color={colors.textPrimary} />
            {pendingFlowsCount > 0 ? (
              <View
                style={[
                  styles.countBadge,
                  {
                    backgroundColor: '#D97706',
                    borderColor: colors.surface
                  }
                ]}
              >
                <Text style={styles.countBadgeText}>
                  {pendingFlowsCount > 9 ? '9+' : String(pendingFlowsCount)}
                </Text>
              </View>
            ) : null}
          </TouchableOpacity>
        ) : null}

        <TouchableOpacity
          activeOpacity={0.78}
          hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
          onPress={() => {
            lightTap();
            onPressNotifications();
          }}
          style={[
            styles.circleIconBtn,
            {
              backgroundColor: colors.surface,
              borderColor: colors.border
            }
          ]}
          accessibilityRole="button"
          accessibilityLabel="Notifications and Live Activities"
        >
          <Bell size={18} strokeWidth={2} color={colors.textPrimary} />
          {hasNotificationDot ? (
            <View
              style={[
                styles.notifDot,
                {
                  backgroundColor: DESIGN_TOKENS.primary,
                  borderColor: colors.surface
                }
              ]}
            />
          ) : null}
        </TouchableOpacity>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  headerOuter: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 14,
    paddingBottom: 10
  },
  rightCluster: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8
  },
  circleIconBtn: {
    width: 40,
    height: 40,
    borderRadius: 20,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
    position: 'relative'
  },
  notifDot: {
    position: 'absolute',
    top: 8,
    right: 9,
    width: 8,
    height: 8,
    borderRadius: 4,
    borderWidth: 1.5
  },
  countBadge: {
    position: 'absolute',
    top: -3,
    right: -3,
    minWidth: 17,
    height: 17,
    borderRadius: 8.5,
    borderWidth: 1.5,
    paddingHorizontal: 3,
    alignItems: 'center',
    justifyContent: 'center'
  },
  countBadgeText: {
    color: '#FFFFFF',
    fontSize: 9.5,
    lineHeight: 11,
    fontFamily: FONT_FAMILY.bold
  },
  centerTabsRow: {
    flexDirection: 'row',
    alignItems: 'center',
    borderRadius: 999,
    borderWidth: 1,
    padding: 3
  },
  centerTabBtn: {
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 16,
    paddingVertical: 5,
    borderRadius: 999
  },
  centerTabText: {
    letterSpacing: -0.2
  }
});
