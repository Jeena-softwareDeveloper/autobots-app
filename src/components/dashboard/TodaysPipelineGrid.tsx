import {
  FileText,
  MessageSquare,
  Users,
  Wallet
} from 'lucide-react-native';
import React from 'react';
import { Pressable, Text, View } from 'react-native';
import { lightTap } from '../../native/haptics';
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
  footnoteColorClass: string;
  icon: React.ReactNode;
  onPress: () => void;
}

function PipelineTile({
  title,
  value,
  footnote,
  footnoteColorClass,
  icon,
  onPress
}: PipelineTileProps): React.JSX.Element {
  return (
    <Pressable
      onPress={() => {
        lightTap();
        onPress();
      }}
      android_ripple={{ color: 'rgba(0, 0, 0, 0.05)' }}
      style={({ pressed }) => (pressed ? { opacity: 0.78 } : undefined)}
      className="flex-1 rounded-2xl border border-[#E2E8F0] bg-white p-3.5"
      accessibilityRole="button"
    >
      <View className="flex-row items-center justify-between">
        <Text
          numberOfLines={1}
          style={{ fontSize: 12.5, fontWeight: '500' }}
          className="flex-1 pr-2 text-[#475569]"
        >
          {title}
        </Text>
        {icon}
      </View>

      <Text
        numberOfLines={1}
        style={{
          fontSize: 22,
          fontWeight: '700',
          letterSpacing: -0.5,
          fontVariant: ['tabular-nums']
        }}
        className="mt-2.5 text-[#0F172A]"
      >
        {value}
      </Text>

      <Text
        numberOfLines={1}
        style={{
          fontSize: 11.5,
          fontWeight: '600',
          fontVariant: ['tabular-nums']
        }}
        className={`mt-1 text-right ${footnoteColorClass}`}
      >
        {footnote}
      </Text>
    </Pressable>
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
  return (
    <View>
      <View className="mb-2.5 flex-row items-center justify-between px-0.5">
        <Text
          style={{ fontSize: 16, fontWeight: '600', letterSpacing: -0.2 }}
          className="text-[#0F172A]"
        >
          Today&apos;s Pipeline
        </Text>
        <Text style={{ fontSize: 12 }} className="text-[#64748B]">
          Auto-synced
        </Text>
      </View>

      <View className="gap-3">
        <View className="flex-row gap-3">
          <PipelineTile
            title="Active Leads"
            value={activeLeadsCount.toLocaleString('en-IN')}
            footnote={`+${leadsTodayCount} today`}
            footnoteColorClass="text-[#16A34A]"
            icon={<Users size={16} strokeWidth={1.75} color="#2563EB" />}
            onPress={onPressLeads}
          />
          <PipelineTile
            title="Live Chats"
            value={liveChatsCount.toLocaleString('en-IN')}
            footnote={`${waitingChatsCount} waiting`}
            footnoteColorClass="text-[#2563EB]"
            icon={<MessageSquare size={16} strokeWidth={1.75} color="#16A34A" />}
            onPress={onPressChats}
          />
        </View>

        <View className="flex-row gap-3">
          <PipelineTile
            title="Billed Today"
            value={formatPaiseToInr(billedTodayPaise)}
            footnote={`${paidTodayCount} paid`}
            footnoteColorClass="text-[#16A34A]"
            icon={<FileText size={16} strokeWidth={1.75} color="#2563EB" />}
            onPress={onPressBilling}
          />
          <PipelineTile
            title="Pending Dues"
            value={formatPaiseToInr(pendingDuesPaise)}
            footnote={`${dueInvoicesCount} due`}
            footnoteColorClass="text-[#D97706]"
            icon={<Wallet size={16} strokeWidth={1.75} color="#D97706" />}
            onPress={onPressDues}
          />
        </View>
      </View>
    </View>
  );
}
