import { Bell, Eraser, ListChecks, Settings, Sparkles } from 'lucide-react-native';
import React from 'react';
import { StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import Svg, { Defs, LinearGradient, Line, Rect, Stop } from 'react-native-svg';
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
  onPressSettings?: () => void;
  /** Clears today's chat bubbles; schedules and pending approvals are kept. */
  onPressClearChat?: () => void;
  hasNotificationDot?: boolean;
  pendingFlowsCount?: number;
  /** Empty home landing mode (AI tab glow; chrome follows app theme). */
  landing?: boolean;
}

export function ChatHeader({
  activeTab,
  onSelectTab,
  onPressMenu,
  onPressNotifications,
  onPressTasksHub,
  onPressSettings,
  onPressClearChat,
  hasNotificationDot = false,
  pendingFlowsCount = 0,
  landing = false
}: ChatHeaderProps): React.JSX.Element {
  const { colors, isDark } = useAppTheme();
  const { rf } = useResponsiveScale();

  const tabs: Array<{ key: ChatHeaderTab; label: string }> = [
    { key: 'ai', label: 'AI' },
    { key: 'apps', label: 'Apps' }
  ];

  const chromeBg = colors.canvas;
  const iconBtnBg = colors.surface;
  const iconBtnBorder = colors.border;
  const iconColor = colors.textPrimary;
  const segmentBg = isDark ? colors.elevated : '#F1F5F9';
  const segmentBorder = colors.border;

  return (
    <View
      style={[
        styles.headerOuter,
        {
          paddingTop: 10,
          backgroundColor: chromeBg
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
          styles.squareIconBtn,
          {
            backgroundColor: iconBtnBg,
            borderColor: iconBtnBorder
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
            stroke={iconColor}
            strokeWidth={2}
            strokeLinecap="round"
          />
          <Line
            x1="2"
            y1="10"
            x2="16"
            y2="10"
            stroke={iconColor}
            strokeWidth={2}
            strokeLinecap="round"
          />
        </Svg>
      </TouchableOpacity>

      <View
        style={[
          styles.centerTabsRow,
          {
            backgroundColor: segmentBg,
            borderColor: segmentBorder
          }
        ]}
      >
        {tabs.map((tab) => {
          const active = activeTab === tab.key;
          const showAiGlow = landing && active && tab.key === 'ai';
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
                active &&
                  !showAiGlow && {
                    backgroundColor: isDark ? '#3F3F46' : '#FFFFFF'
                  },
                showAiGlow ? styles.aiGlowTab : undefined
              ]}
              accessibilityRole="tab"
              accessibilityState={{ selected: active }}
            >
              {showAiGlow ? (
                <View style={[StyleSheet.absoluteFill, styles.aiGlowFill]} pointerEvents="none">
                  <Svg width="100%" height="100%" viewBox="0 0 72 28" preserveAspectRatio="none">
                    <Defs>
                      <LinearGradient id="aiTabGrad" x1="0" y1="0" x2="1" y2="1">
                        <Stop offset="0" stopColor="#2563EB" />
                        <Stop offset="1" stopColor="#7C3AED" />
                      </LinearGradient>
                    </Defs>
                    <Rect x="0" y="0" width="72" height="28" rx="14" fill="url(#aiTabGrad)" />
                  </Svg>
                </View>
              ) : null}
              <View style={styles.tabLabelRow}>
                {tab.key === 'ai' && active ? (
                  <Sparkles
                    size={12}
                    strokeWidth={2.4}
                    color={showAiGlow ? '#E0E7FF' : colors.textPrimary}
                  />
                ) : null}
                <Text
                  style={[
                    styles.centerTabText,
                    {
                      fontSize: rf(13.5),
                      color: active
                        ? showAiGlow
                          ? '#F8FAFC'
                          : colors.textPrimary
                        : colors.textMuted,
                      fontFamily: active ? FONT_FAMILY.bold : FONT_FAMILY.semibold,
                      fontWeight: active ? '700' : '600'
                    }
                  ]}
                >
                  {tab.label}
                </Text>
              </View>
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
            style={[styles.squareIconBtn, { backgroundColor: iconBtnBg, borderColor: iconBtnBorder }]}
            accessibilityRole="button"
            accessibilityLabel="Clear chat"
          >
            <Eraser size={17} strokeWidth={2} color={iconColor} />
          </TouchableOpacity>
        ) : null}

        {onPressTasksHub && !landing ? (
          <TouchableOpacity
            activeOpacity={0.78}
            hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
            onPress={() => {
              lightTap();
              onPressTasksHub();
            }}
            style={[
              styles.squareIconBtn,
              {
                backgroundColor: iconBtnBg,
                borderColor: iconBtnBorder
              }
            ]}
            accessibilityRole="button"
            accessibilityLabel={
              pendingFlowsCount > 0
                ? `${pendingFlowsCount} pending flows`
                : 'AI Tasks Hub'
            }
          >
            <ListChecks size={17} strokeWidth={2} color={iconColor} />
            {pendingFlowsCount > 0 ? (
              <View
                style={[
                  styles.countBadge,
                  {
                    backgroundColor: '#D97706',
                    borderColor: iconBtnBg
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
            styles.squareIconBtn,
            {
              backgroundColor: iconBtnBg,
              borderColor: iconBtnBorder
            }
          ]}
          accessibilityRole="button"
          accessibilityLabel="Notifications and Live Activities"
        >
          <Bell size={18} strokeWidth={2} color={iconColor} />
          {hasNotificationDot ? (
            <View
              style={[
                styles.notifDot,
                {
                  backgroundColor: DESIGN_TOKENS.primary,
                  borderColor: iconBtnBg
                }
              ]}
            />
          ) : null}
        </TouchableOpacity>

        {onPressSettings ? (
          <TouchableOpacity
            activeOpacity={0.78}
            hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
            onPress={() => {
              lightTap();
              onPressSettings();
            }}
            style={[
              styles.squareIconBtn,
              {
                backgroundColor: iconBtnBg,
                borderColor: iconBtnBorder
              }
            ]}
            accessibilityRole="button"
            accessibilityLabel="Settings"
          >
            <Settings size={17} strokeWidth={2} color={iconColor} />
          </TouchableOpacity>
        ) : null}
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
  squareIconBtn: {
    width: 40,
    height: 40,
    borderRadius: 12,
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
    paddingHorizontal: 14,
    paddingVertical: 5,
    borderRadius: 999,
    overflow: 'hidden',
    minWidth: 58
  },
  aiGlowTab: {
    minWidth: 68,
    backgroundColor: '#2563EB'
  },
  aiGlowFill: {
    borderRadius: 999,
    overflow: 'hidden'
  },
  tabLabelRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4
  },
  centerTabText: {
    letterSpacing: -0.2
  }
});
