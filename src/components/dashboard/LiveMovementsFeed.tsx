import { ArrowRight, Bell, MessageSquare } from 'lucide-react-native';
import React, { useMemo, useState } from 'react';
import { Pressable, Text, View } from 'react-native';
import { lightTap } from '../../native/haptics';
import type { Conversation } from '../../types/inbox.types';
import type { Lead } from '../../types/lead.types';
import type { RecoveryDueItem } from '../../types/recovery.types';
import { formatPaiseToInr } from '../../utils/currency';
import { formatTimeAgoOrClock } from '../../utils/date';

export type MovementFilter = 'all' | 'leads' | 'dues';

export type MovementItemTarget =
  | { kind: 'lead'; leadId: string }
  | {
      kind: 'chat';
      conversationId: string;
      contactName: string;
      contactPhone: string;
      leadStatus: Lead['status'];
    }
  | { kind: 'invoice'; invoiceId: string };

export interface LiveMovementsFeedProps {
  leads: Lead[];
  conversations: Conversation[];
  dues: RecoveryDueItem[];
  onPressMovement: (target: MovementItemTarget) => void;
}

interface MovementEntry {
  id: string;
  category: 'leads' | 'dues';
  kind: 'qualifier' | 'closer' | 'dues';
  title: string;
  description: string;
  timestampIso: string;
  timestampMs: number;
  target: MovementItemTarget;
}

const FILTERS: Array<{ key: MovementFilter; label: string }> = [
  { key: 'all', label: 'All' },
  { key: 'leads', label: 'Leads' },
  { key: 'dues', label: 'Dues' }
];

export function LiveMovementsFeed({
  leads,
  conversations,
  dues,
  onPressMovement
}: LiveMovementsFeedProps): React.JSX.Element {
  const [filter, setFilter] = useState<MovementFilter>('all');

  const movements = useMemo(() => {
    const entries: MovementEntry[] = [];

    for (const lead of leads.slice(0, 6)) {
      const ts = lead.lastContactedAt ?? lead.updatedAt ?? lead.createdAt;
      const ms = Date.parse(ts);
      const locationPart = [lead.companyName, lead.city].filter(Boolean).join(' · ');
      const desc = lead.aiSummary
        ? `${lead.contactName}: ${lead.aiSummary}`
        : `${lead.contactName}${locationPart ? ` (${locationPart})` : ''} entered via ${lead.source.label}`;

      entries.push({
        id: `lead-${lead.id}`,
        category: 'leads',
        kind: 'qualifier',
        title: 'Qualifier → Closer Bot',
        description: desc,
        timestampIso: ts,
        timestampMs: Number.isNaN(ms) ? 0 : ms,
        target: { kind: 'lead', leadId: lead.id }
      });
    }

    for (const conv of conversations.slice(0, 6)) {
      const ts = conv.lastMessageAt ?? conv.updatedAt;
      const ms = Date.parse(ts);
      const preview = conv.lastMessagePreview
        ? `${conv.lead.contactName}: ${conv.lastMessagePreview}`
        : `${conv.lead.contactName} conversation active on WhatsApp`;

      entries.push({
        id: `chat-${conv.id}`,
        category: 'leads',
        kind: 'closer',
        title: 'Closer Bot · WhatsApp',
        description: preview,
        timestampIso: ts,
        timestampMs: Number.isNaN(ms) ? 0 : ms,
        target: {
          kind: 'chat',
          conversationId: conv.id,
          contactName: conv.lead.contactName,
          contactPhone: conv.lead.contactPhone,
          leadStatus: conv.lead.status
        }
      });
    }

    for (const due of dues.slice(0, 6)) {
      const latestLink = due.paymentLinks[0];
      const ts = latestLink?.createdAt ?? due.createdAt;
      const ms = Date.parse(ts);
      const amount = formatPaiseToInr(due.totalPaise);
      const desc = latestLink
        ? `${due.lead.contactName} · ${due.invoiceNumber} (${amount}) link ${latestLink.status.toLowerCase()}`
        : `${due.lead.contactName} · ${due.invoiceNumber} (${amount}) pending recovery`;

      entries.push({
        id: `due-${due.id}`,
        category: 'dues',
        kind: 'dues',
        title: 'Dues Bot · Reminder',
        description: desc,
        timestampIso: ts,
        timestampMs: Number.isNaN(ms) ? 0 : ms,
        target: { kind: 'invoice', invoiceId: due.id }
      });
    }

    entries.sort((a, b) => b.timestampMs - a.timestampMs);

    if (filter === 'all') {
      return entries.slice(0, 8);
    }
    return entries.filter((entry) => entry.category === filter).slice(0, 8);
  }, [conversations, dues, filter, leads]);

  return (
    <View>
      <View className="mb-2.5 flex-row items-center justify-between px-0.5">
        <Text
          style={{ fontSize: 16, fontWeight: '600', letterSpacing: -0.2 }}
          className="text-[#0F172A]"
        >
          Live Movements
        </Text>

        <View className="flex-row items-center gap-1.5">
          {FILTERS.map((opt) => {
            const active = filter === opt.key;
            return (
              <Pressable
                key={opt.key}
                onPress={() => {
                  lightTap();
                  setFilter(opt.key);
                }}
                android_ripple={{ color: 'rgba(37, 99, 235, 0.12)' }}
                style={({ pressed }) => (pressed ? { opacity: 0.78 } : undefined)}
                className={`min-h-[30px] justify-center rounded-full px-3 ${
                  active
                    ? 'bg-[#2563EB]'
                    : 'border border-[#E2E8F0] bg-white'
                }`}
                accessibilityRole="button"
                accessibilityState={{ selected: active }}
              >
                <Text
                  style={{ fontSize: 12, fontWeight: '600' }}
                  className={active ? 'text-white' : 'text-[#475569]'}
                >
                  {opt.label}
                </Text>
              </Pressable>
            );
          })}
        </View>
      </View>

      {movements.length === 0 ? (
        <View className="rounded-2xl border border-[#E2E8F0] bg-white p-4">
          <Text style={{ fontSize: 13 }} className="text-center text-[#64748B]">
            No live bot activity recorded in this category yet.
          </Text>
        </View>
      ) : (
        <View className="gap-2.5">
          {movements.map((item) => {
            const relTime = formatTimeAgoOrClock(item.timestampIso);
            const isJustNow = relTime === 'Just now';

            const badgeBg =
              item.kind === 'qualifier'
                ? 'bg-[#ECFDF5]'
                : item.kind === 'closer'
                  ? 'bg-[#EFF6FF]'
                  : 'bg-[#FFF7ED]';

            const badgeIcon =
              item.kind === 'qualifier' ? (
                <ArrowRight size={17} strokeWidth={2} color="#16A34A" />
              ) : item.kind === 'closer' ? (
                <MessageSquare size={17} strokeWidth={2} color="#2563EB" />
              ) : (
                <Bell size={17} strokeWidth={2} color="#D97706" />
              );

            return (
              <Pressable
                key={item.id}
                onPress={() => {
                  lightTap();
                  onPressMovement(item.target);
                }}
                android_ripple={{ color: 'rgba(0, 0, 0, 0.05)' }}
                style={({ pressed }) => (pressed ? { opacity: 0.78 } : undefined)}
                className="flex-row items-start rounded-2xl border border-[#E2E8F0] bg-white p-3.5"
                accessibilityRole="button"
              >
                <View
                  style={{ width: 36, height: 36 }}
                  className={`mr-3 items-center justify-center rounded-full ${badgeBg}`}
                >
                  {badgeIcon}
                </View>

                <View className="flex-1">
                  <View className="flex-row items-center justify-between gap-2">
                    <Text
                      numberOfLines={1}
                      style={{ fontSize: 14, fontWeight: '600' }}
                      className="flex-1 text-[#0F172A]"
                    >
                      {item.title}
                    </Text>
                    <Text
                      style={{
                        fontSize: 11.5,
                        fontWeight: isJustNow ? '600' : '400',
                        fontVariant: ['tabular-nums']
                      }}
                      className={isJustNow ? 'text-[#16A34A]' : 'text-[#64748B]'}
                    >
                      {relTime}
                    </Text>
                  </View>

                  <Text
                    numberOfLines={2}
                    style={{ fontSize: 12.5, lineHeight: 18 }}
                    className="mt-1 text-[#475569]"
                  >
                    {item.description}
                  </Text>
                </View>
              </Pressable>
            );
          })}
        </View>
      )}
    </View>
  );
}
