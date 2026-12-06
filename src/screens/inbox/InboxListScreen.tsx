import type { BottomTabScreenProps } from '@react-navigation/bottom-tabs';
import type { CompositeScreenProps } from '@react-navigation/native';
import type { NativeStackScreenProps } from '@react-navigation/native-stack';
import { useInfiniteQuery } from '@tanstack/react-query';
import { MessageSquare, Search, X } from 'lucide-react-native';
import React, { useMemo, useState } from 'react';
import {
  FlatList,
  Pressable,
  RefreshControl,
  Text,
  TextInput,
  View
} from 'react-native';
import { ConversationRow } from '../../components/inbox/ConversationRow';
import { AppHeader } from '../../components/layout/AppHeader';
import { ScreenWrapper } from '../../components/layout/ScreenWrapper';
import { WorkspaceSwitcherSheet } from '../../components/settings/WorkspaceSwitcherSheet';
import { EmptyState } from '../../components/ui/EmptyState';
import { Loader } from '../../components/ui/Loader';
import { COLORS } from '../../config/theme';
import { lightTap } from '../../native/haptics';
import type {
  AppStackParamList,
  MainTabParamList
} from '../../navigation/navigationTypes';
import { inboxService } from '../../services/inboxService';
import { useTenantStore } from '../../store/tenantStore';

type Props = CompositeScreenProps<
  BottomTabScreenProps<MainTabParamList, 'InboxTab'>,
  NativeStackScreenProps<AppStackParamList>
>;

type InboxTabFilter = 'all' | 'hot' | 'unread';

const FILTER_TABS: Array<{ key: InboxTabFilter; label: string }> = [
  { key: 'all', label: 'All' },
  { key: 'hot', label: 'Hot' },
  { key: 'unread', label: 'Unread' }
];

export function InboxListScreen({ navigation }: Props): React.JSX.Element {
  const activeTenantId = useTenantStore((s) => s.activeTenantId);
  const [filter, setFilter] = useState<InboxTabFilter>('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [switcherOpen, setSwitcherOpen] = useState(false);

  const conversationsQuery = useInfiniteQuery({
    queryKey: ['conversations', activeTenantId, filter],
    queryFn: ({ pageParam }) =>
      inboxService.listConversations({
        cursor: pageParam,
        limit: 20,
        ...(filter === 'hot' ? { onlyHot: true } : {}),
        ...(filter === 'unread' ? { unreadOnly: true } : {})
      }),
    initialPageParam: undefined as string | undefined,
    getNextPageParam: (lastPage) => lastPage.nextCursor ?? undefined,
    enabled: Boolean(activeTenantId)
  });

  const conversations = useMemo(() => {
    const items = conversationsQuery.data?.pages.flatMap((p) => p.items) ?? [];
    const term = searchQuery.trim().toLowerCase();
    if (!term) {
      return items;
    }
    return items.filter(
      (item) =>
        item.lead.contactName.toLowerCase().includes(term) ||
        item.lead.contactPhone.includes(term) ||
        (item.lastMessagePreview?.toLowerCase().includes(term) ?? false)
    );
  }, [conversationsQuery.data, searchQuery]);

  return (
    <ScreenWrapper
      edges={['top']}
      className="bg-surface"
      header={
        <AppHeader
          variant="workspace"
          onPressWorkspace={() => setSwitcherOpen(true)}
          onPressSettings={() => navigation.navigate('BotConfig')}
          onPressProfile={() => navigation.navigate('ProfileSettings')}
        />
      }
    >
      <View className="bg-surface px-4 pb-2 pt-2.5">
        <View className="h-10 flex-row items-center rounded-full bg-canvas px-3.5">
          <Search size={16} strokeWidth={1.75} color={COLORS.textMuted} />
          <TextInput
            value={searchQuery}
            onChangeText={setSearchQuery}
            placeholder="Search chats"
            placeholderTextColor={COLORS.textMuted}
            style={{ fontSize: 14 }}
            className="ml-2 flex-1 py-1 text-ink"
          />
          {searchQuery.length > 0 ? (
            <Pressable
              onPress={() => setSearchQuery('')}
              className="p-1"
              accessibilityRole="button"
              accessibilityLabel="Clear search"
            >
              <X size={15} strokeWidth={1.75} color={COLORS.textMuted} />
            </Pressable>
          ) : null}
        </View>

        <View className="mt-2.5 flex-row gap-2">
          {FILTER_TABS.map((tab) => {
            const active = filter === tab.key;
            return (
              <Pressable
                key={tab.key}
                onPress={() => {
                  lightTap();
                  setFilter(tab.key);
                }}
                android_ripple={{ color: 'rgba(0, 0, 0, 0.06)' }}
                style={({ pressed }) => (pressed ? { opacity: 0.72 } : undefined)}
                className={`min-h-[34px] justify-center rounded-full px-4 ${
                  active ? 'bg-primary-tint' : 'bg-canvas'
                }`}
                accessibilityRole="button"
              >
                <Text
                  style={{ fontSize: 13, fontWeight: active ? '600' : '500' }}
                  className={active ? 'text-primary' : 'text-secondary'}
                >
                  {tab.label}
                </Text>
              </Pressable>
            );
          })}
        </View>
      </View>

      {conversationsQuery.isLoading ? (
        <Loader label="Loading chats..." />
      ) : (
        <FlatList
          data={conversations}
          keyExtractor={(item) => item.id}
          contentContainerClassName="flex-grow bg-surface pb-6"
          refreshControl={
            <RefreshControl
              refreshing={conversationsQuery.isRefetching}
              onRefresh={() => void conversationsQuery.refetch()}
              tintColor={COLORS.primary}
            />
          }
          onEndReached={() => {
            if (
              conversationsQuery.hasNextPage &&
              !conversationsQuery.isFetchingNextPage
            ) {
              void conversationsQuery.fetchNextPage();
            }
          }}
          onEndReachedThreshold={0.4}
          renderItem={({ item }) => (
            <ConversationRow
              conversation={item}
              onPress={() =>
                navigation.navigate('ChatDetail', {
                  conversationId: item.id,
                  contactName: item.lead.contactName,
                  contactPhone: item.lead.contactPhone,
                  leadStatus: item.lead.status
                })
              }
            />
          )}
          ListEmptyComponent={
            <EmptyState
              icon={<MessageSquare size={24} strokeWidth={1.75} color={COLORS.primary} />}
              title="No chats yet"
              description="Customer WhatsApp conversations will appear here."
            />
          }
        />
      )}

      <WorkspaceSwitcherSheet
        visible={switcherOpen}
        onClose={() => setSwitcherOpen(false)}
      />
    </ScreenWrapper>
  );
}
