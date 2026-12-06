import { Link2, Menu, Wallet } from 'lucide-react-native';
import React from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { lightTap } from '../../native/haptics';
import { useSidebarStore } from '../../store/sidebarStore';
import { formatPaiseToInr } from '../../utils/currency';

export interface JeenuChatHeaderProps {
  connectedAppsCount: number;
  walletPaise: string;
  onPressWallet: () => void;
  onPressChannels: () => void;
}

export function JeenuChatHeader({
  connectedAppsCount,
  walletPaise,
  onPressWallet,
  onPressChannels
}: JeenuChatHeaderProps): React.JSX.Element {
  const openSidebar = useSidebarStore((s) => s.openSidebar);

  return (
    <View
      style={{
        height: 52,
        backgroundColor: '#FFFFFF',
        paddingHorizontal: 14,
        borderBottomWidth: 1,
        borderBottomColor: '#E2E8F0'
      }}
      className="flex-row items-center justify-between"
    >
      <View className="flex-row items-center gap-2">
        <Pressable
          onPress={() => {
            lightTap();
            openSidebar();
          }}
          android_ripple={{ color: 'rgba(0, 0, 0, 0.05)', borderless: true }}
          style={({ pressed }) => (pressed ? { opacity: 0.72 } : undefined)}
          className="h-10 w-10 items-center justify-center rounded-full"
          accessibilityRole="button"
          accessibilityLabel="Open left drawer"
        >
          <Menu size={22} strokeWidth={2} color="#0F172A" />
        </Pressable>

        <Pressable
          onPress={() => {
            lightTap();
            onPressWallet();
          }}
          android_ripple={{ color: 'rgba(0, 0, 0, 0.05)' }}
          style={({ pressed }) => (pressed ? { opacity: 0.78 } : undefined)}
          className="min-h-[36px] flex-row items-center gap-1.5 rounded-full border border-[#E2E8F0] bg-[#F8FAFC] px-3"
          accessibilityRole="button"
          accessibilityLabel="Wallet and collections"
        >
          <Wallet size={14} strokeWidth={2} color="#16A34A" />
          <Text
            style={{
              fontSize: 12.5,
              fontWeight: '700',
              fontVariant: ['tabular-nums']
            }}
            className="text-[#0F172A]"
          >
            {formatPaiseToInr(walletPaise)}
          </Text>
        </Pressable>
      </View>

      <Pressable
        onPress={() => {
          lightTap();
          onPressChannels();
        }}
        android_ripple={{ color: 'rgba(0, 0, 0, 0.05)' }}
        style={({ pressed }) => (pressed ? { opacity: 0.78 } : undefined)}
        className="min-h-[36px] flex-row items-center gap-1.5 rounded-full border border-[#E2E8F0] bg-[#F8FAFC] px-2.5"
        accessibilityRole="button"
        accessibilityLabel="Connected apps"
      >
        <View
          className={`h-2 w-2 rounded-full ${
            connectedAppsCount >= 3
              ? 'bg-[#16A34A]'
              : connectedAppsCount > 0
                ? 'bg-[#2563EB]'
                : 'bg-[#D97706]'
          }`}
        />
        <Link2 size={13} strokeWidth={2} color="#475569" />
        <Text
          style={{
            fontSize: 11.5,
            fontWeight: '600',
            fontVariant: ['tabular-nums']
          }}
          className="text-[#0F172A]"
        >
          {connectedAppsCount}/3
        </Text>
      </Pressable>
    </View>
  );
}
