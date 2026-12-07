import {
  MessageSquare,
  Receipt,
  Users,
  Wallet
} from 'lucide-react-native';
import React from 'react';
import { StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { lightTap } from '../../native/haptics';
import { useResponsiveScale } from '../../theme/responsive';
import { FONT_FAMILY } from '../../theme/typography';
import { useAppTheme } from '../../theme/useAppTheme';
import { formatPaiseToInr } from '../../utils/currency';

export interface TodaysPipelineGridProps {
  activeLeadsCount: number;
  leadsTodayCount: number;
  liveChatsCount: number;
  waitingChatsCount: number;
  billedTodayPaise: string;
  paidTodayCount: number;
  pendingDuesPaise: string;
  dueInvoicesCount: number;
  onPressLeads: () => void;
  onPressChats: () => void;
  onPressBilling: () => void;
  onPressDues: () => void;
}

interface PipelineTileProps {
  title: string;
  value: string;
  footnote: string;
  footnoteColor: string;
  icon: React.ReactNode;
  onPress: () => void;
}

function PipelineTile({
  title,
  value,
  footnote,
  footnoteColor,
  icon,
  onPress
}: PipelineTileProps): React.JSX.Element {
  const { colors, isDark } = useAppTheme();
  const { rf } = useResponsiveScale();

  return (
    <TouchableOpacity
      activeOpacity={0.82}
      onPress={() => {
        lightTap();
        onPress();
      }}
      style={[
        styles.tile,
        {
          backgroundColor: isDark ? colors.surface : '#FFFFFF',
          borderColor: colors.border
        }
      ]}
      accessibilityRole="button"
    >
      <View style={styles.tileTopRow}>
        <Text
          numberOfLines={1}
          style={[
            styles.tileTitle,
            { fontSize: rf(13), color: colors.textSecondary }
          ]}
        >
          {title}
        </Text>
        <View style={styles.tileIconSlot}>{icon}</View>
      </View>

      <Text
        numberOfLines={1}
        adjustsFontSizeToFit
        style={[
          styles.tileValue,
          { fontSize: rf(22), color: colors.textPrimary }
        ]}
      >
        {value}
      </Text>

      <Text
        numberOfLines={1}
        style={[
          styles.tileFootnote,
          { fontSize: rf(12), color: footnoteColor }
        ]}
      >
        {footnote}
      </Text>
    </TouchableOpacity>
  );
}

export function TodaysPipelineGrid({
  activeLeadsCount,
  leadsTodayCount,
  liveChatsCount,
  waitingChatsCount,
  billedTodayPaise,
  paidTodayCount,
  pendingDuesPaise,
  dueInvoicesCount,
  onPressLeads,
  onPressChats,
  onPressBilling,
  onPressDues
}: TodaysPipelineGridProps): React.JSX.Element {
  const { colors, isDark } = useAppTheme();
  const { rf } = useResponsiveScale();

  const greenTone = isDark ? '#4ADE80' : '#16A34A';
  const blueTone = isDark ? '#60A5FA' : '#2563EB';
  const orangeTone = isDark ? '#FB923C' : '#EA580C';

  return (
    <View>
      <View style={styles.headerRow}>
        <Text
          style={[
            styles.headerTitle,
            { fontSize: rf(16), color: colors.textPrimary }
          ]}
        >
          Today&apos;s Pipeline
        </Text>
        <Text
          style={[
            styles.headerSub,
            { fontSize: rf(12), color: colors.textMuted }
          ]}
        >
          Auto-synced
        </Text>
      </View>

      <View style={styles.gridWrap}>
        <PipelineTile
          title="Active Leads"
          value={activeLeadsCount.toLocaleString('en-IN')}
          footnote={`+${leadsTodayCount} today`}
          footnoteColor={greenTone}
          icon={<Users size={16} strokeWidth={1.9} color={blueTone} />}
          onPress={onPressLeads}
        />
        <PipelineTile
          title="Live Chats"
          value={liveChatsCount.toLocaleString('en-IN')}
          footnote={`${waitingChatsCount} waiting`}
          footnoteColor={blueTone}
          icon={<MessageSquare size={16} strokeWidth={1.9} color={greenTone} />}
          onPress={onPressChats}
        />
        <PipelineTile
          title="Billed Today"
          value={formatPaiseToInr(billedTodayPaise)}
          footnote={`${paidTodayCount} paid`}
          footnoteColor={greenTone}
          icon={<Receipt size={16} strokeWidth={1.9} color={blueTone} />}
          onPress={onPressBilling}
        />
        <PipelineTile
          title="Pending Dues"
          value={formatPaiseToInr(pendingDuesPaise)}
          footnote={`${dueInvoicesCount} due`}
          footnoteColor={orangeTone}
          icon={<Wallet size={16} strokeWidth={1.9} color={orangeTone} />}
          onPress={onPressDues}
        />
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  headerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 10,
    paddingHorizontal: 2
  },
  headerTitle: {
    fontFamily: FONT_FAMILY.bold,
    letterSpacing: -0.2
  },
  headerSub: {
    fontFamily: FONT_FAMILY.medium
  },
  gridWrap: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'space-between',
    rowGap: 12
  },
  tile: {
    width: '48%',
    borderRadius: 16,
    borderWidth: 1,
    padding: 14
  },
  tileTopRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 6
  },
  tileTitle: {
    flex: 1,
    fontFamily: FONT_FAMILY.semibold
  },
  tileIconSlot: {
    flexShrink: 0
  },
  tileValue: {
    marginTop: 8,
    fontFamily: FONT_FAMILY.bold,
    letterSpacing: -0.4,
    fontVariant: ['tabular-nums']
  },
  tileFootnote: {
    marginTop: 4,
    fontFamily: FONT_FAMILY.semibold,
    fontVariant: ['tabular-nums']
  }
});
