import type { NativeStackScreenProps } from '@react-navigation/native-stack';
import {
  useInfiniteQuery,
  useMutation,
  useQuery,
  useQueryClient
} from '@tanstack/react-query';
import { Send } from 'lucide-react-native';
import React, { useEffect, useMemo, useState } from 'react';
import { FlatList, Pressable, TextInput, View } from 'react-native';
import { AiControlBar } from '../../components/inbox/AiControlBar';
import { ChatBubble } from '../../components/inbox/ChatBubble';
import { AppHeader } from '../../components/layout/AppHeader';
import { SafeBottomContainer } from '../../components/layout/SafeBottomContainer';
import { ScreenWrapper } from '../../components/layout/ScreenWrapper';
import { Avatar } from '../../components/ui/Avatar';
import { Loader } from '../../components/ui/Loader';
import { useAssistantName } from '../../store/assistantNameStore';
import { COLORS } from '../../config/theme';
import { errorPulse, lightTap, successPulse } from '../../native/haptics';
import type { AppStackParamList } from '../../navigation/navigationTypes';
import { inboxService } from '../../services/inboxService';
import { useTenantStore } from '../../store/tenantStore';
import { useToastStore } from '../../store/toastStore';

type Props = NativeStackScreenProps<AppStackParamList, 'ChatDetail'>;

export function ChatDetailScreen({ navigation, route }: Props): React.JSX.Element {
  const assistantName = useAssistantName();
  const { conversationId, contactName } = route.params;
  const queryClient = useQueryClient();
  const activeTenantId = useTenantStore((s) => s.activeTenantId);
  const showToast = useToastStore((s) => s.showToast);

  const [draftMessage, setDraftMessage] = useState('');
  const [aiAutoReply, setAiAutoReply] = useState(true);

  const conversationsLookup = useQuery({
    queryKey: ['conversations-lookup', activeTenantId, conversationId],
    queryFn: () => inboxService.listConversations({ limit: 50 }),
    enabled: Boolean(activeTenantId)
  });

  const matchedConversation = useMemo(
    () =>
      conversationsLookup.data?.items.find((item) => item.id === conversationId),
    [conversationsLookup.data, conversationId]
  );

  useEffect(() => {
    if (matchedConversation) {
      setAiAutoReply(matchedConversation.lead.aiAutoReply);
    }
  }, [matchedConversation]);

  const messagesQuery = useInfiniteQuery({
    queryKey: ['messages', activeTenantId, conversationId],
    queryFn: ({ pageParam }) => inboxService.listMessages(conversationId, pageParam),
    initialPageParam: undefined as string | undefined,
    getNextPageParam: (lastPage) => lastPage.nextCursor ?? undefined,
    enabled: Boolean(activeTenantId && conversationId)
  });

  const messages = useMemo(
    () => messagesQuery.data?.pages.flatMap((page) => page.items) ?? [],
    [messagesQuery.data]
  );

  const toggleAiMutation = useMutation({
    mutationFn: (nextValue: boolean) =>
      inboxService.toggleAiAutoReply(conversationId, nextValue),
    onMutate: (nextValue) => {
      const previous = aiAutoReply;
      setAiAutoReply(nextValue);
      return { previous };
    },
    onSuccess: (res) => {
      successPulse();
      setAiAutoReply(res.aiAutoReply);
      void queryClient.invalidateQueries({ queryKey: ['conversations', activeTenantId] });
      showToast({
        type: 'info',
        message: res.aiAutoReply
          ? `${assistantName} auto-reply enabled`
          : 'Manual mode enabled'
      });
    },
    onError: (error: Error, _vars, context) => {
      errorPulse();
      if (context) {
        setAiAutoReply(context.previous);
      }
      showToast({ type: 'error', message: error.message });
    }
  });

  const sendMessageMutation = useMutation({
    mutationFn: (content: string) =>
      inboxService.sendManualMessage(conversationId, content),
    onSuccess: () => {
      successPulse();
      setDraftMessage('');
      void queryClient.invalidateQueries({
        queryKey: ['messages', activeTenantId, conversationId]
      });
      void queryClient.invalidateQueries({ queryKey: ['conversations', activeTenantId] });
    },
    onError: (error: Error) => {
      errorPulse();
      showToast({ type: 'error', message: error.message });
    }
  });

  const handleSend = (): void => {
    const trimmed = draftMessage.trim();
    if (!trimmed || sendMessageMutation.isPending) {
      return;
    }
    lightTap();
    sendMessageMutation.mutate(trimmed);
  };

  const canSend = Boolean(draftMessage.trim()) && !sendMessageMutation.isPending;

  return (
    <ScreenWrapper
      edges={['top', 'bottom']}
      keyboardAvoiding
      contentClassName="bg-jeenu-chatbg"
      header={
        <AppHeader
          variant="contextual"
          title={contactName}
          subtitle={aiAutoReply ? `${assistantName} replying` : 'Manual'}
          leftElement={<Avatar fullName={contactName} size="sm" />}
          onBack={() => navigation.goBack()}
        />
      }
      bottomBar={
        <SafeBottomContainer className="border-t-0 bg-jeenu-chatbg pt-2">
          <View className="flex-row items-end gap-2">
            <TextInput
              value={draftMessage}
              onChangeText={setDraftMessage}
              placeholder="Message"
              placeholderTextColor={COLORS.textMuted}
              multiline
              maxLength={4096}
              style={{ minHeight: 44, fontSize: 15 }}
              className="max-h-28 flex-1 rounded-full bg-surface px-4 py-2.5 text-ink"
            />
            <Pressable
              onPress={handleSend}
              disabled={!canSend}
              android_ripple={{ color: 'rgba(255, 255, 255, 0.2)', borderless: true }}
              style={({ pressed }) => [
                { width: 44, height: 44 },
                canSend && pressed ? { opacity: 0.72 } : undefined
              ]}
              className={`items-center justify-center rounded-full ${
                canSend ? 'bg-primary' : 'bg-muted/40'
              }`}
              accessibilityRole="button"
              accessibilityLabel="Send message"
            >
              <Send size={18} strokeWidth={1.75} color="#FFFFFF" />
            </Pressable>
          </View>
        </SafeBottomContainer>
      }
    >
      <AiControlBar
        aiAutoReply={aiAutoReply}
        disabled={toggleAiMutation.isPending}
        onToggle={(nextVal) => toggleAiMutation.mutate(nextVal)}
      />

      {messagesQuery.isLoading ? (
        <Loader label="Loading messages..." />
      ) : (
        <FlatList
          data={messages}
          inverted
          keyExtractor={(item) => item.id}
          contentContainerClassName="flex-grow px-3 py-2.5"
          onEndReached={() => {
            if (messagesQuery.hasNextPage && !messagesQuery.isFetchingNextPage) {
              void messagesQuery.fetchNextPage();
            }
          }}
          onEndReachedThreshold={0.4}
          renderItem={({ item }) => <ChatBubble message={item} />}
        />
      )}
    </ScreenWrapper>
  );
}
