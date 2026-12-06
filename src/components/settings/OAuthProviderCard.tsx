import {
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  Link2,
  Megaphone,
  MessageCircle,
  Unlink
} from 'lucide-react-native';
import React, { useState } from 'react';
import { ActivityIndicator, Pressable, Text, View } from 'react-native';
import { lightTap } from '../../native/haptics';
import type {
  OAuthConnectionSummary,
  OAuthProvider
} from '../../types/tenant.types';

export interface OAuthProviderMeta {
  provider: OAuthProvider;
  title: string;
  description: string;
}

export interface OAuthProviderCardProps {
  meta: OAuthProviderMeta;
  connection?: OAuthConnectionSummary;
  loading?: boolean;
  highlighted?: boolean;
  onConnect: () => void;
  onDisconnect: () => void;
}

const PROVIDER_VISUALS: Record<
  OAuthProvider,
  {
    bgClass: string;
    iconColor: string;
    tags: string[];
  }
> = {
  WHATSAPP_CLOUD: {
    bgClass: 'bg-[#ECFDF5]',
    iconColor: '#16A34A',
    tags: ['AI Replies', 'GST Bills', 'Reminders']
  },
  META_ADS: {
    bgClass: 'bg-[#EFF6FF]',
    iconColor: '#2563EB',
    tags: ['FB & IG Ads', 'Instant Leads']
  }
};

function renderProviderIcon(provider: OAuthProvider, color: string): React.JSX.Element {
  switch (provider) {
    case 'WHATSAPP_CLOUD':
      return <MessageCircle size={21} strokeWidth={2} color={color} />;
    case 'META_ADS':
      return <Megaphone size={21} strokeWidth={2} color={color} />;
  }
}

export function OAuthProviderCard({
  meta,
  connection,
  loading = false,
  highlighted = false,
  onConnect,
  onDisconnect
}: OAuthProviderCardProps): React.JSX.Element {
  const [detailsOpen, setDetailsOpen] = useState(false);
  const status = connection?.status ?? 'DISCONNECTED';
  const isConnected = status === 'CONNECTED';
  const isExpired = status === 'EXPIRED';
  const visual = PROVIDER_VISUALS[meta.provider];

  return (
    <View
      className={`gap-3 rounded-2xl border bg-white p-3.5 ${
        highlighted
          ? 'border-[#2563EB]'
          : isConnected
            ? 'border-[#BBF7D0]'
            : 'border-[#E2E8F0]'
      }`}
    >
      <Pressable
        onPress={() => {
          lightTap();
          setDetailsOpen((prev) => !prev);
        }}
        className="flex-row items-center gap-3"
        accessibilityRole="button"
        accessibilityLabel={`${meta.title} details`}
      >
        <View
          style={{ width: 42, height: 42 }}
          className={`items-center justify-center rounded-2xl ${visual.bgClass}`}
        >
          {renderProviderIcon(meta.provider, visual.iconColor)}
        </View>

        <View className="flex-1">
          <Text
            numberOfLines={1}
            style={{ fontSize: 15, fontWeight: '700' }}
            className="text-[#0F172A]"
          >
            {meta.title}
          </Text>

          <View className="mt-1 flex-row items-center gap-1.5">
            <View
              className={`flex-row items-center gap-1 rounded-full px-2 py-0.5 ${
                isConnected
                  ? 'bg-[#ECFDF5]'
                  : isExpired
                    ? 'bg-[#FFF7ED]'
                    : 'bg-[#F1F5F9]'
              }`}
            >
              <View
                className={`h-1.5 w-1.5 rounded-full ${
                  isConnected
                    ? 'bg-[#16A34A]'
                    : isExpired
                      ? 'bg-[#D97706]'
                      : 'bg-[#94A3B8]'
                }`}
              />
              <Text
                style={{ fontSize: 11, fontWeight: '700' }}
                className={
                  isConnected
                    ? 'text-[#16A34A]'
                    : isExpired
                      ? 'text-[#D97706]'
                      : 'text-[#64748B]'
                }
              >
                {isConnected ? 'Connected' : isExpired ? 'Expired' : 'Not Linked'}
              </Text>
            </View>
          </View>
        </View>

        <View className="h-8 w-8 items-center justify-center rounded-full bg-[#F8FAFC]">
          {detailsOpen ? (
            <ChevronUp size={16} strokeWidth={2} color="#64748B" />
          ) : (
            <ChevronDown size={16} strokeWidth={2} color="#64748B" />
          )}
        </View>
      </Pressable>

      {detailsOpen ? (
        <View className="gap-2.5 rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] p-3">
          <Text style={{ fontSize: 12.5, lineHeight: 18 }} className="text-[#475569]">
            {meta.description}
          </Text>
          <View className="flex-row flex-wrap gap-1.5">
            {visual.tags.map((tag) => (
              <View
                key={tag}
                className="rounded-full border border-[#E2E8F0] bg-white px-2.5 py-0.5"
              >
                <Text style={{ fontSize: 11, fontWeight: '500' }} className="text-[#475569]">
                  {tag}
                </Text>
              </View>
            ))}
          </View>
        </View>
      ) : null}

      {isConnected && connection?.externalAccountId ? (
        <View className="flex-row items-center justify-between rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] px-3 py-2">
          <View className="flex-row items-center gap-1.5">
            <CheckCircle2 size={14} strokeWidth={2} color="#16A34A" />
            <Text style={{ fontSize: 11.5, fontWeight: '500' }} className="text-[#64748B]">
              Account ID
            </Text>
          </View>
          <Text
            numberOfLines={1}
            style={{
              fontSize: 12,
              fontWeight: '600',
              fontVariant: ['tabular-nums']
            }}
            className="max-w-[55%] text-[#0F172A]"
          >
            {connection.externalAccountId}
          </Text>
        </View>
      ) : null}

      <View className="flex-row gap-2">
        {isConnected ? (
          <Pressable
            onPress={() => {
              lightTap();
              onDisconnect();
            }}
            disabled={loading}
            style={({ pressed }) => (pressed ? { opacity: 0.78 } : undefined)}
            className="min-h-[40px] flex-1 flex-row items-center justify-center gap-1.5 rounded-xl border border-[#FECACA] bg-[#FEF2F2] px-3"
            accessibilityRole="button"
          >
            {loading ? (
              <ActivityIndicator size="small" color="#DC2626" />
            ) : (
              <>
                <Unlink size={14} strokeWidth={2} color="#DC2626" />
                <Text style={{ fontSize: 12.5, fontWeight: '600' }} className="text-[#DC2626]">
                  Disconnect
                </Text>
              </>
            )}
          </Pressable>
        ) : (
          <Pressable
            onPress={() => {
              lightTap();
              onConnect();
            }}
            disabled={loading}
            style={({ pressed }) => (pressed ? { opacity: 0.82 } : undefined)}
            className={`min-h-[42px] flex-1 flex-row items-center justify-center gap-1.5 rounded-xl px-4 ${
              isExpired ? 'bg-[#D97706]' : 'bg-[#2563EB]'
            }`}
            accessibilityRole="button"
          >
            {loading ? (
              <ActivityIndicator size="small" color="#FFFFFF" />
            ) : (
              <>
                <Link2 size={15} strokeWidth={2} color="#FFFFFF" />
                <Text style={{ fontSize: 13, fontWeight: '600' }} className="text-white">
                  {isExpired ? 'Reconnect App' : 'Connect App'}
                </Text>
              </>
            )}
          </Pressable>
        )}
      </View>
    </View>
  );
}
