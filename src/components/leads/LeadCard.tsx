import { Check } from 'lucide-react-native';
import React from 'react';
import {
  ActivityIndicator,
  Pressable,
  StyleSheet,
  Text,
  View
} from 'react-native';
import { BOT_BRAND } from '../../config/brand';
import { COLORS } from '../../config/theme';
import { lightTap } from '../../native/haptics';
import type { Lead, LeadStatus } from '../../types/lead.types';
import { formatDisplayPhone } from '../../utils/phone';

export interface LeadCardProps {
  lead: Lead;
  selected?: boolean;
  selectionMode?: boolean;
  outreachLoading?: boolean;
  onPress: () => void;
  onLongPress?: () => void;
  onPressOutreach?: () => void;
}

const STATUS_META: Record<LeadStatus, { label: string; colorClass: string }> = {
  NEW: { label: 'New', colorClass: 'text-secondary' },
  AI_CHATTING: { label: `${BOT_BRAND.name} chatting`, colorClass: 'text-primary' },
  HOT: { label: 'Hot lead', colorClass: 'text-warning' },
  CONVERTED: { label: 'Converted', colorClass: 'text-success' },
  LOST: { label: 'Lost', colorClass: 'text-muted' }
};

export function LeadCard({
  lead,
  selected = false,
  selectionMode = false,
  outreachLoading = false,
  onPress,
  onLongPress,
  onPressOutreach
}: LeadCardProps): React.JSX.Element {
  const statusInfo = STATUS_META[lead.status];
  const secondaryLine = [
    formatDisplayPhone(lead.contactPhone),
    lead.companyName,
    lead.city
  ]
    .filter(Boolean)
    .join(' · ');

  return (
    <View className={selected ? 'bg-primary-soft' : 'bg-surface'}>
      <Pressable
        onPress={onPress}
        onLongPress={onLongPress}
        android_ripple={{ color: 'rgba(0, 0, 0, 0.06)' }}
        style={({ pressed }) => (pressed ? { opacity: 0.72 } : undefined)}
        className="min-h-[72px] flex-row items-center justify-between px-4 py-3"
        accessibilityRole="button"
      >
        <View className="flex-1 flex-row items-center pr-3">
          {selectionMode ? (
            <View
              className={`mr-3 h-5 w-5 items-center justify-center rounded border ${
                selected
                  ? 'border-primary bg-primary'
                  : 'border-border bg-surface'
              }`}
            >
              {selected ? <Check size={13} strokeWidth={2} color="#FFFFFF" /> : null}
            </View>
          ) : null}

          <View className="flex-1">
            <View className="flex-row items-center gap-2">
              <Text
                numberOfLines={1}
                style={{ fontSize: 15.5, fontWeight: '500' }}
                className="flex-shrink text-ink"
              >
                {lead.contactName}
              </Text>
              <Text
                style={{ fontSize: 12, fontWeight: '500' }}
                className={statusInfo.colorClass}
              >
                · {statusInfo.label}
              </Text>
            </View>
            <Text
              numberOfLines={1}
              style={{ fontSize: 13 }}
              className="mt-0.5 text-secondary"
            >
              {secondaryLine}
            </Text>
          </View>
        </View>

        {onPressOutreach && !selectionMode ? (
          <Pressable
            onPress={() => {
              lightTap();
              onPressOutreach();
            }}
            disabled={outreachLoading}
            android_ripple={{ color: 'rgba(0, 128, 105, 0.12)' }}
            style={({ pressed }) => (pressed ? { opacity: 0.72 } : undefined)}
            className="min-h-[36px] min-w-[84px] items-center justify-center rounded-full border border-primary/30 px-3"
            accessibilityRole="button"
          >
            {outreachLoading ? (
              <ActivityIndicator size="small" color={COLORS.primary} />
            ) : (
              <Text
                style={{ fontSize: 12.5, fontWeight: '600' }}
                className="text-primary"
              >
                Ask {BOT_BRAND.name}
              </Text>
            )}
          </Pressable>
        ) : null}
      </Pressable>
      <View
        style={{
          height: StyleSheet.hairlineWidth,
          backgroundColor: COLORS.border,
          marginLeft: 16
        }}
      />
    </View>
  );
}
