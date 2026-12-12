import { CheckCheck, FileText } from 'lucide-react-native';
import React from 'react';
import { Text, View } from 'react-native';
import { COLORS } from '../../config/theme';
import { useAssistantName } from '../../store/assistantNameStore';
import type { Message } from '../../types/inbox.types';
import { formatTimeAgoOrClock } from '../../utils/date';

export interface ChatBubbleProps {
  message: Message;
}

export function ChatBubble({ message }: ChatBubbleProps): React.JSX.Element {
  const assistantName = useAssistantName();
  const isLead = message.senderType === 'LEAD';
  const isAi = message.senderType === 'AI_BOT';
  const timeText = formatTimeAgoOrClock(message.createdAt);

  if (isLead) {
    return (
      <View className="mb-2 max-w-[82%] self-start rounded-lg bg-surface px-3 py-2">
        <Text style={{ fontSize: 14.5, lineHeight: 20 }} className="text-ink">
          {message.content}
        </Text>
        <Text
          style={{ fontSize: 11 }}
          className="mt-1 text-right text-muted"
        >
          {timeText}
        </Text>
      </View>
    );
  }

  return (
    <View className="mb-2 max-w-[82%] self-end rounded-lg bg-primary-tint px-3 py-2">
      <View className="mb-0.5 flex-row items-center justify-between gap-2">
        <Text
          style={{ fontSize: 11, fontWeight: '600' }}
          className="text-primary"
        >
          {isAi ? assistantName : (message.senderProfile?.fullName ?? 'Staff')}
        </Text>
        {message.messageType === 'DOCUMENT' ? (
          <FileText size={11} strokeWidth={1.75} color={COLORS.primary} />
        ) : null}
      </View>
      <Text style={{ fontSize: 14.5, lineHeight: 20 }} className="text-ink">
        {message.content}
      </Text>
      <View className="mt-1 flex-row items-center justify-end gap-1">
        <Text style={{ fontSize: 11 }} className="text-secondary">
          {timeText}
        </Text>
        <CheckCheck size={14} strokeWidth={2} color={COLORS.tickBlue} />
      </View>
    </View>
  );
}
