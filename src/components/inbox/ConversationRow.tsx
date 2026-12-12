import { CheckCheck, Phone } from 'lucide-react-native';
import React, { useRef } from 'react';
import {
  Linking,
  StyleSheet,
  Text,
  TouchableOpacity,
  View
} from 'react-native';
import ReanimatedSwipeable, {
  type SwipeableMethods
} from 'react-native-gesture-handler/ReanimatedSwipeable';
import { useAssistantName } from '../../store/assistantNameStore';
import { lightTap } from '../../native/haptics';
import { useResponsiveScale } from '../../theme/responsive';
import { getStatusPalette } from '../../theme/statusTokens';
import { FONT_FAMILY } from '../../theme/typography';
import { useAppTheme } from '../../theme/useAppTheme';
import type { Conversation } from '../../types/inbox.types';
import { formatTimeAgoOrClock } from '../../utils/date';
import { Avatar } from '../ui/Avatar';

export interface ConversationRowProps {
  conversation: Conversation;
  onPress: () => void;
}

export function ConversationRow({
  conversation,
  onPress
}: ConversationRowProps): React.JSX.Element {
  const assistantName = useAssistantName();
  const { colors, isDark } = useAppTheme();
  const { rf } = useResponsiveScale();
  const swipeRef = useRef<SwipeableMethods>(null);

  const hasUnread = conversation.unreadCount > 0;
  const isHot = conversation.lead.status === 'HOT';
  const timestamp = conversation.lastMessageAt ?? conversation.updatedAt;
  const hotPalette = getStatusPalette('attention', isDark);
  const activePalette = getStatusPalette('active', isDark);

  const handleCall = (): void => {
    lightTap();
    swipeRef.current?.close();
    if (conversation.lead.contactPhone) {
      void Linking.openURL(`tel:${conversation.lead.contactPhone}`);
    }
  };

  const renderRightActions = (): React.JSX.Element => (
    <TouchableOpacity
      activeOpacity={0.85}
      onPress={handleCall}
      style={styles.swipeCallBtn}
      accessibilityRole="button"
      accessibilityLabel={`Call ${conversation.lead.contactName}`}
    >
      <Phone size={18} strokeWidth={2.1} color="#FFFFFF" />
      <Text style={[styles.swipeCallText, { fontSize: rf(12) }]}>Call</Text>
    </TouchableOpacity>
  );

  return (
    <ReanimatedSwipeable
      ref={swipeRef}
      overshootRight={false}
      renderRightActions={renderRightActions}
    >
      <TouchableOpacity
        activeOpacity={0.78}
        onPress={() => {
          lightTap();
          onPress();
        }}
        style={[
          styles.rowCard,
          {
            backgroundColor: colors.surface,
            borderBottomColor: colors.border
          }
        ]}
        accessibilityRole="button"
      >
        <View style={styles.rowInner}>
          <Avatar fullName={conversation.lead.contactName} size="md" />

          <View style={styles.contentCol}>
            <View style={styles.topLine}>
              <Text
                numberOfLines={1}
                style={[
                  styles.nameText,
                  {
                    fontSize: rf(15.5),
                    color: colors.textPrimary,
                    fontFamily: hasUnread
                      ? FONT_FAMILY.bold
                      : FONT_FAMILY.semibold
                  }
                ]}
              >
                {conversation.lead.contactName}
              </Text>
              <Text
                numberOfLines={1}
                style={[
                  styles.timeText,
                  {
                    fontSize: rf(12),
                    color: hasUnread
                      ? isDark
                        ? '#60A5FA'
                        : '#0052CC'
                      : colors.textMuted,
                    fontFamily: hasUnread ? FONT_FAMILY.semibold : FONT_FAMILY.regular
                  }
                ]}
              >
                {formatTimeAgoOrClock(timestamp)}
              </Text>
            </View>

            <View style={styles.bottomLine}>
              <View style={styles.previewRow}>
                {!hasUnread ? (
                  <CheckCheck size={14} strokeWidth={1.9} color="#0052CC" />
                ) : null}
                <Text
                  numberOfLines={1}
                  style={[
                    styles.previewText,
                    {
                      fontSize: rf(13.5),
                      color: hasUnread ? colors.textPrimary : colors.textSecondary,
                      fontFamily: hasUnread
                        ? FONT_FAMILY.medium
                        : FONT_FAMILY.regular
                    }
                  ]}
                >
                  {conversation.lastMessagePreview || conversation.lead.contactPhone}
                </Text>
              </View>

              <View style={styles.badgesRow}>
                {isHot ? (
                  <View
                    style={[
                      styles.miniBadge,
                      {
                        backgroundColor: hotPalette.bg,
                        borderColor: hotPalette.border
                      }
                    ]}
                  >
                    <Text
                      style={[
                        styles.miniBadgeText,
                        { fontSize: rf(11), color: hotPalette.color }
                      ]}
                    >
                      Needs attention
                    </Text>
                  </View>
                ) : conversation.lead.aiAutoReply ? (
                  <View
                    style={[
                      styles.miniBadge,
                      {
                        backgroundColor: activePalette.bg,
                        borderColor: activePalette.border
                      }
                    ]}
                  >
                    <Text
                      style={[
                        styles.miniBadgeText,
                        { fontSize: rf(11), color: activePalette.color }
                      ]}
                    >
                      {assistantName}
                    </Text>
                  </View>
                ) : null}

                {hasUnread ? (
                  <View style={styles.unreadBubble}>
                    <Text style={[styles.unreadText, { fontSize: rf(11) }]}>
                      {conversation.unreadCount > 99 ? '99+' : conversation.unreadCount}
                    </Text>
                  </View>
                ) : null}
              </View>
            </View>
          </View>
        </View>
      </TouchableOpacity>
    </ReanimatedSwipeable>
  );
}

const styles = StyleSheet.create({
  rowCard: {
    minHeight: 72,
    paddingHorizontal: 16,
    paddingVertical: 14,
    borderBottomWidth: StyleSheet.hairlineWidth,
    justifyContent: 'center'
  },
  rowInner: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12
  },
  contentCol: {
    flex: 1,
    gap: 4
  },
  topLine: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 8
  },
  nameText: {
    flex: 1
  },
  timeText: {
    fontVariant: ['tabular-nums'],
    flexShrink: 0
  },
  bottomLine: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 8
  },
  previewRow: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5
  },
  previewText: {
    flex: 1
  },
  badgesRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    flexShrink: 0
  },
  miniBadge: {
    borderRadius: 999,
    borderWidth: 1,
    paddingHorizontal: 8,
    paddingVertical: 2
  },
  miniBadgeText: {
    fontFamily: FONT_FAMILY.semibold
  },
  unreadBubble: {
    minWidth: 22,
    height: 22,
    borderRadius: 11,
    backgroundColor: '#0052CC',
    paddingHorizontal: 6,
    alignItems: 'center',
    justifyContent: 'center'
  },
  unreadText: {
    fontFamily: FONT_FAMILY.bold,
    color: '#FFFFFF',
    fontVariant: ['tabular-nums']
  },
  swipeCallBtn: {
    width: 82,
    minHeight: 44,
    backgroundColor: '#16A34A',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 4
  },
  swipeCallText: {
    fontFamily: FONT_FAMILY.semibold,
    color: '#FFFFFF'
  }
});
