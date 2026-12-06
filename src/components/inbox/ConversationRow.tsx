import { CheckCheck } from 'lucide-react-native';
import React from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { BOT_BRAND } from '../../config/brand';
import { COLORS } from '../../config/theme';
import { lightTap } from '../../native/haptics';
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
  const { lead } = conversation;
  const timestamp = conversation.lastMessageAt ?? conversation.updatedAt;
  const hasUnread = conversation.unreadCount > 0;

  return (
    <View className="bg-surface">
      <Pressable
        onPress={() => {
          lightTap();
          onPress();
        }}
        android_ripple={{ color: 'rgba(0, 0, 0, 0.06)' }}
        style={({ pressed }) => (pressed ? { opacity: 0.72 } : undefined)}
        className="min-h-[72px] flex-row items-center px-4 py-2.5"
        accessibilityRole="button"
      >
        <Avatar fullName={lead.contactName} size="md" />

        <View className="ml-3.5 flex-1">
          <View className="flex-row items-center justify-between">
            <Text
              numberOfLines={1}
              style={{ fontSize: 15.5, fontWeight: '500' }}
              className="flex-1 pr-2 text-ink"
            >
              {lead.contactName}
            </Text>
            <Text
              style={{ fontSize: 12 }}
              className={hasUnread ? 'font-medium text-jeenu-live' : 'text-muted'}
            >
              {formatTimeAgoOrClock(timestamp)}
            </Text>
          </View>

          <View className="mt-1 flex-row items-center justify-between gap-2">
            <View className="flex-1 flex-row items-center">
              {!hasUnread && conversation.lastMessagePreview ? (
                <CheckCheck
                  size={14}
                  strokeWidth={1.75}
                  color={COLORS.tickBlue}
                  className="mr-1 shrink-0"
                />
              ) : null}
              <Text
                numberOfLines={1}
                style={{ fontSize: 13.5 }}
                className={`flex-1 ${
                  hasUnread ? 'font-medium text-ink' : 'text-secondary'
                }`}
              >
                {conversation.lastMessagePreview ?? 'No messages yet'}
              </Text>
            </View>

            <View className="flex-row items-center gap-1.5">
              {lead.status === 'HOT' ? (
                <Text
                  style={{ fontSize: 11, fontWeight: '600' }}
                  className="text-warning"
                >
                  Hot
                </Text>
              ) : null}
              {lead.aiAutoReply ? (
                <Text
                  style={{ fontSize: 11, fontWeight: '500' }}
                  className="text-primary"
                >
                  {BOT_BRAND.name}
                </Text>
              ) : null}
              {hasUnread ? (
                <View className="h-5 min-w-[20px] items-center justify-center rounded-full bg-jeenu-live px-1.5">
                  <Text
                    style={{ fontSize: 11, fontWeight: '700' }}
                    className="text-white"
                  >
                    {conversation.unreadCount}
                  </Text>
                </View>
              ) : null}
            </View>
          </View>
        </View>
      </Pressable>
      <View
        style={{
          height: StyleSheet.hairlineWidth,
          backgroundColor: COLORS.border,
          marginLeft: 76
        }}
      />
    </View>
  );
}
