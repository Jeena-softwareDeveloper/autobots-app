import React from 'react';
import { Text, View } from 'react-native';
import { BOT_BRAND } from '../../config/brand';
import { useAssistantName } from '../../store/assistantNameStore';
import { useResponsiveScale } from '../../theme/responsive';
import { useAppTheme } from '../../theme/useAppTheme';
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
  const { colors, isDark } = useAppTheme();
  const { rf } = useResponsiveScale();
  const assistantName = useAssistantName();
  const firstName = ownerName?.trim().split(/\s+/)[0];
  const greeting = firstName ? `Hello, ${firstName}` : assistantName;

  const statusLine = summary
    ? `${assistantName} is watching your chats • ${summary.hotLeads} hot leads waiting • ${formatPaiseToInr(summary.collectedTodayPaise)} collected today`
    : `${BOT_BRAND.subtitle} — syncing your latest leads & chats`;

  return (
    <Card
      onPress={onPress}
      style={{
        backgroundColor: isDark ? '#052E16' : '#EFFBF4',
        borderColor: isDark ? '#166534' : 'rgba(0, 128, 105, 0.25)'
      }}
    >
      <View className="flex-row items-center gap-3">
        <JeenuAvatar size="md" isActive={isActive} />
        <View className="flex-1">
          <View className="flex-row items-center justify-between gap-2">
            <Text
              numberOfLines={1}
              style={{ fontSize: rf(16), color: colors.textPrimary }}
              className="flex-1 font-heading-bold"
            >
              {greeting}
            </Text>
            <View
              style={{
                backgroundColor: colors.surface,
                borderColor: colors.border
              }}
              className="flex-row items-center gap-1.5 rounded-full border px-2.5 py-1"
            >
              <View
                className={`h-2 w-2 rounded-full ${
                  isActive ? 'bg-jeenu-live' : 'bg-muted'
                }`}
              />
              <Text
                style={{
                  fontSize: rf(12),
                  color: isDark ? '#4ADE80' : '#006653'
                }}
                className="font-sans-semibold"
              >
                {isActive ? `${assistantName} is Active` : `${assistantName} Paused`}
              </Text>
            </View>
          </View>
          <Text
            style={{
              fontSize: rf(13),
              lineHeight: rf(18),
              color: colors.textSecondary
            }}
            className="mt-1 font-sans"
          >
            {statusLine}
          </Text>
        </View>
      </View>
    </Card>
  );
}
