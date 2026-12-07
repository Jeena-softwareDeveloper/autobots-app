import {
  Flame,
  IndianRupee,
  MessageSquare,
  Mic,
  Sparkles
} from 'lucide-react-native';
import React from 'react';
import { Pressable, ScrollView, Text, View } from 'react-native';
import { lightTap } from '../../native/haptics';
import { useResponsiveScale } from '../../theme/responsive';
import { useAppTheme } from '../../theme/useAppTheme';

export type QuickMenuTagKey = 'bill' | 'dues' | 'chats' | 'leads' | 'daily_brief';

export interface QuickMenuTagsBarProps {
  disabled?: boolean;
  onSelectTag: (tag: QuickMenuTagKey) => void;
}

const MENU_TAGS: Array<{
  key: QuickMenuTagKey;
  label: string;
}> = [
  { key: 'bill', label: 'Bill' },
  { key: 'dues', label: 'Dues' },
  { key: 'chats', label: 'Chats' },
  { key: 'leads', label: 'Leads' },
  { key: 'daily_brief', label: 'Daily Brief' }
];

function renderTagIcon(key: QuickMenuTagKey): React.JSX.Element {
  switch (key) {
    case 'bill':
      return <Mic size={14} strokeWidth={2} color="#2563EB" />;
    case 'dues':
      return <IndianRupee size={14} strokeWidth={2} color="#D97706" />;
    case 'chats':
      return <MessageSquare size={14} strokeWidth={2} color="#16A34A" />;
    case 'leads':
      return <Flame size={14} strokeWidth={2} color="#2563EB" />;
    case 'daily_brief':
      return <Sparkles size={14} strokeWidth={2} color="#16A34A" />;
  }
}

export function QuickMenuTagsBar({
  disabled = false,
  onSelectTag
}: QuickMenuTagsBarProps): React.JSX.Element {
  const { colors } = useAppTheme();
  const { rf } = useResponsiveScale();

  return (
    <View style={{ backgroundColor: colors.canvas }} className="pb-1 pt-1.5">
      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        contentContainerClassName="gap-2 px-3.5"
        keyboardShouldPersistTaps="handled"
      >
        {MENU_TAGS.map((tag) => (
          <Pressable
            key={tag.key}
            onPress={() => {
              lightTap();
              onSelectTag(tag.key);
            }}
            disabled={disabled}
            android_ripple={{ color: 'rgba(37, 99, 235, 0.08)' }}
            style={({ pressed }) => [
              {
                backgroundColor: colors.surface,
                borderColor: colors.border
              },
              pressed ? { opacity: 0.76 } : undefined
            ]}
            className="min-h-[36px] flex-row items-center gap-1.5 rounded-full border px-3 py-1.5"
            accessibilityRole="button"
            accessibilityLabel={tag.label}
          >
            {renderTagIcon(tag.key)}
            <Text style={{ fontSize: rf(12.5), fontWeight: '600', color: colors.textPrimary }}>
              {tag.label}
            </Text>
          </Pressable>
        ))}
      </ScrollView>
    </View>
  );
}
