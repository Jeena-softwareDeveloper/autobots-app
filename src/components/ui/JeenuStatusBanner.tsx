import React from 'react';
import { Text, View } from 'react-native';
import { BOT_BRAND } from '../../config/brand';
import type { DashboardSummary } from '../../types/tenant.types';
import { formatPaiseToInr } from '../../utils/currency';
import { Card } from './Card';
import { JeenuAvatar } from './JeenuAvatar';

export interface JeenuStatusBannerProps {
  ownerName?: string | null;
  summary?: DashboardSummary;
  isActive?: boolean;
  onPress?: () => void;
}

export function JeenuStatusBanner({
  ownerName,
  summary,
  isActive = true,
  onPress
}: JeenuStatusBannerProps): React.JSX.Element {
  const firstName = ownerName?.trim().split(/\s+/)[0];
  const greeting = firstName ? `Hello, ${firstName}` : BOT_BRAND.title;

  const statusLine = summary
    ? `${BOT_BRAND.name} is watching your chats • ${summary.hotLeads} hot leads waiting • ${formatPaiseToInr(summary.collectedTodayPaise)} collected today`
    : `${BOT_BRAND.subtitle} — syncing your latest leads & chats`;

  return (
    <Card
      onPress={onPress}
      className="border-jeenu-primary/25 bg-[#EFFBF4]"
    >
      <View className="flex-row items-center gap-3">
        <JeenuAvatar size="md" isActive={isActive} />
        <View className="flex-1">
          <View className="flex-row items-center justify-between gap-2">
            <Text
              numberOfLines={1}
              className="flex-1 font-heading-bold text-base text-ink"
            >
              {greeting}
            </Text>
            <View className="flex-row items-center gap-1.5 rounded-full border border-jeenu-primary/20 bg-surface px-2.5 py-1">
              <View
                className={`h-2 w-2 rounded-full ${
                  isActive ? 'bg-jeenu-live' : 'bg-muted'
                }`}
              />
              <Text className="font-sans-semibold text-[11px] text-jeenu-deep">
                {isActive ? `${BOT_BRAND.name} is Active` : `${BOT_BRAND.name} Paused`}
              </Text>
            </View>
          </View>
          <Text className="mt-1 font-sans text-xs leading-4 text-secondary">
            {statusLine}
          </Text>
        </View>
      </View>
    </Card>
  );
}
