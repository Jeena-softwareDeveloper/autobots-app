import { useNavigation } from '@react-navigation/native';
import type { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { useInfiniteQuery } from '@tanstack/react-query';
import { MessageSquare, Search, X } from 'lucide-react-native';
import React, { useMemo, useState } from 'react';
import {
  FlatList,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View
} from 'react-native';
import { ConversationRow } from '../../components/inbox/ConversationRow';
import { AppHeader } from '../../components/layout/AppHeader';
import { ScreenWrapper } from '../../components/layout/ScreenWrapper';
import { WorkspaceSwitcherSheet } from '../../components/settings/WorkspaceSwitcherSheet';
import { EmptyState } from '../../components/ui/EmptyState';
import { Loader } from '../../components/ui/Loader';
import { lightTap } from '../../native/haptics';
import type { AppStackParamList } from '../../navigation/navigationTypes';
import { inboxService } from '../../services/inboxService';
import { useTenantStore } from '../../store/tenantStore';
import { useResponsiveScale } from '../../theme/responsive';
import { DESIGN_TOKENS } from '../../theme/tokens';
import { FONT_FAMILY } from '../../theme/typography';
import { useAppTheme } from '../../theme/useAppTheme';

export interface InboxListScreenProps {
  embedded?: boolean;
}

type InboxTabFilter = 'all' | 'ai_replying' | 'takeover';

const FILTER_TABS: Array<{ key: InboxTabFilter; label: string }> = [
  { key: 'all', label: 'All Leads' },
  { key: 'ai_replying', label: 'AI Replying' },
  { key: 'takeover', label: 'Needs Takeover' }
];

export function InboxListScreen({
  embedded = false
}: InboxListScreenProps = {}): React.JSX.Element {
  const navigation = useNavigation<NativeStackNavigationProp<AppStackParamList>>();
  const activeTenantId = useTenantStore((s) => s.activeTenantId);
  const { colors, isDark } = useAppTheme();
  const { rf } = useResponsiveScale();

  const [filter, setFilter] = useState<InboxTabFilter>('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [switcherOpen, setSwitcherOpen] = useState(false);

  const conversationsQuery = useInfiniteQuery({
    queryKey: ['conversations', activeTenantId, filter],
    queryFn: ({ pageParam }) =>
      inboxService.listConversations({
        cursor: pageParam,
        limit: 20
      }),
    initialPageParam: undefined as string | undefined,
    getNextPageParam: (lastPage) => lastPage.nextCursor ?? undefined,
    enabled: Boolean(activeTenantId)
  });

  const conversations = useMemo(() => {
    const items = conversationsQuery.data?.pages.flatMap((p) => p.items) ?? [];
    const byMode = items.filter((item) => {
      if (filter === 'ai_replying') {
        return item.lead.aiAutoReply;
      }
      if (filter === 'takeover') {
        return !item.lead.aiAutoReply || item.unreadCount > 0 || item.lead.status === 'HOT';
      }
      return true;
    });

    const term = searchQuery.trim().toLowerCase();
    if (!term) {
      return byMode;
    }
    return byMode.filter(
      (item) =>
        item.lead.contactName.toLowerCase().includes(term) ||
        item.lead.contactPhone.includes(term) ||
        (item.lastMessagePreview?.toLowerCase().includes(term) ?? false)
    );
  }, [conversationsQuery.data, filter, searchQuery]);

  const content = (
    <View style={[styles.flexOne, { backgroundColor: colors.canvas }]}>
      <View
        style={[
          styles.stickyFilterWrap,
          {
            backgroundColor: colors.surface,
            borderBottomColor: colors.border
          }
        ]}
      >
        <View
          style={[
            styles.searchPill,
            {
              backgroundColor: colors.canvas,
              borderColor: colors.border
            }
          ]}
        >
          <Search size={17} strokeWidth={1.9} color={colors.textMuted} />
          <TextInput
            value={searchQuery}
            onChangeText={setSearchQuery}
            placeholder="Search customer chats"
            placeholderTextColor={colors.textMuted}
            style={[
              styles.searchInput,
              { fontSize: rf(14.5), color: colors.textPrimary }
            ]}
          />
          {searchQuery.length > 0 ? (
            <TouchableOpacity
              activeOpacity={0.75}
              onPress={() => setSearchQuery('')}
              style={styles.clearSearchBtn}
              accessibilityRole="button"
              accessibilityLabel="Clear search"
            >
              <X size={16} strokeWidth={2} color={colors.textMuted} />
            </TouchableOpacity>
          ) : null}
        </View>

        <View style={styles.filterRow}>
          {FILTER_TABS.map((tab) => {
            const active = filter === tab.key;
            return (
              <TouchableOpacity
                key={tab.key}
                activeOpacity={0.78}
                onPress={() => {
                  lightTap();
                  setFilter(tab.key);
                }}
                style={[
                  styles.filterChip,
                  {
                    backgroundColor: active
                      ? DESIGN_TOKENS.primary
                      : isDark
                        ? '#18181B'
                        : DESIGN_TOKENS.canvas,
                    borderColor: active ? DESIGN_TOKENS.primary : colors.border
                  }
                ]}
                accessibilityRole="button"
                accessibilityState={{ selected: active }}
              >
                <Text
                  numberOfLines={1}
                  style={[
                    styles.filterChipText,
                    {
                      fontSize: rf(13),
                      color: active ? '#FFFFFF' : colors.textSecondary
                    }
                  ]}
                >
                  {tab.label}
                </Text>
              </TouchableOpacity>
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
          contentContainerStyle={styles.listContent}
          overScrollMode="never"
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
              icon={<MessageSquare size={24} strokeWidth={1.75} color={DESIGN_TOKENS.primary} />}
              title="No chats yet"
              description="Customer WhatsApp conversations will appear here."
            />
          }
        />
      )}

      {!embedded ? (
        <WorkspaceSwitcherSheet
          visible={switcherOpen}
          onClose={() => setSwitcherOpen(false)}
        />
      ) : null}
    </View>
  );

  if (embedded) {
    return content;
  }

  return (
    <ScreenWrapper
      edges={['top']}
      noPadding
      header={
        <AppHeader
          variant="workspace"
          onPressWorkspace={() => setSwitcherOpen(true)}
          onPressSettings={() => navigation.navigate('BotConfig')}
          onPressProfile={() => navigation.navigate('ProfileSettings')}
        />
      }
    >
      {content}
    </ScreenWrapper>
  );
}

const styles = StyleSheet.create({
  flexOne: {
    flex: 1
  },
  stickyFilterWrap: {
    paddingHorizontal: 14,
    paddingTop: 10,
    paddingBottom: 10,
    borderBottomWidth: StyleSheet.hairlineWidth,
    gap: 10
  },
  searchPill: {
    minHeight: 44,
    borderRadius: 999,
    borderWidth: 1,
    paddingHorizontal: 14,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8
  },
  searchInput: {
    flex: 1,
    paddingVertical: 8,
    fontFamily: FONT_FAMILY.regular
  },
  clearSearchBtn: {
    width: 36,
    height: 36,
    alignItems: 'center',
    justifyContent: 'center'
  },
  filterRow: {
    flexDirection: 'row',
    gap: 8
  },
  filterChip: {
    minHeight: 44,
    borderRadius: 999,
    borderWidth: 1,
    paddingHorizontal: 14,
    alignItems: 'center',
    justifyContent: 'center'
  },
  filterChipText: {
    fontFamily: FONT_FAMILY.semibold
  },
  listContent: {
    flexGrow: 1,
    paddingBottom: 24
  }
});
