import { Bell, ListChecks } from 'lucide-react-native';
import React from 'react';
import { StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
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
  hasNotificationDot?: boolean;
}

export function ChatHeader({
  activeTab,
  onSelectTab,
  onPressMenu,
  onPressNotifications,
  onPressTasksHub,
  hasNotificationDot = false
}: ChatHeaderProps): React.JSX.Element {
  const insets = useSafeAreaInsets();
  const { colors } = useAppTheme();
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
          paddingTop: Math.max(insets.top, 8) + 6,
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

      <View style={styles.centerTabsRow}>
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
              style={styles.centerTabBtn}
              accessibilityRole="tab"
              accessibilityState={{ selected: active }}
            >
              <Text
                style={[
                  styles.centerTabText,
                  {
                    fontSize: rf(16),
                    color: active ? colors.textPrimary : colors.textMuted,
                    fontFamily: active ? FONT_FAMILY.bold : FONT_FAMILY.semibold,
                    fontWeight: active ? '700' : '600'
                  }
                ]}
              >
                {tab.label}
              </Text>
              <View
                style={[
                  styles.activeUnderline,
                  {
                    backgroundColor: active ? colors.textPrimary : 'transparent'
                  }
                ]}
              />
            </TouchableOpacity>
          );
        })}
      </View>

      <View style={styles.rightCluster}>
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
            accessibilityLabel="AI Tasks Hub"
          >
            <ListChecks size={17} strokeWidth={2} color={colors.textPrimary} />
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
  centerTabsRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 24
  },
  centerTabBtn: {
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 4,
    gap: 5
  },
  centerTabText: {
    letterSpacing: -0.2
  },
  activeUnderline: {
    width: 18,
    height: 2.5,
    borderRadius: 2
  }
});
