import { AlertTriangle } from 'lucide-react-native';
import React from 'react';
import { Text, TouchableOpacity, View } from 'react-native';
import { COLORS } from '../../config/theme';
import { useTenantStore } from '../../store/tenantStore';

export interface QuotaBannerProps {
  metricLabel?: string;
  used?: number;
  limit?: number;
  onPressUpgrade?: () => void;
}

export function QuotaBanner({
  metricLabel,
  used,
  limit,
  onPressUpgrade
}: QuotaBannerProps): React.JSX.Element | null {
  const planLocked = useTenantStore((state) => state.planLocked);

  const ratio =
    typeof used === 'number' && typeof limit === 'number' && limit > 0
      ? used / limit
      : 0;
  const nearOrAtLimit = ratio >= 0.8;

  if (!planLocked && !nearOrAtLimit) {
    return null;
  }

  const isCritical = planLocked || ratio >= 1;
  const containerClass = isCritical
    ? 'border-danger/30 bg-red-50'
    : 'border-warning/30 bg-orange-50';
  const titleClass = isCritical ? 'text-red-900' : 'text-orange-900';
  const iconColor = isCritical ? COLORS.danger : COLORS.warning;

  const title = planLocked
    ? 'Workspace Plan Inactive'
    : ratio >= 1
      ? `${metricLabel ?? 'Monthly Bot'} Quota Reached`
      : `${metricLabel ?? 'Monthly Bot'} Quota Nearly Full`;

  const description = planLocked
    ? 'Your business plan is suspended or expired. Contact support or renew to continue automated bot actions.'
    : `Used ${used ?? 0} of ${limit ?? 0} this month.`;

  return (
    <View className={`rounded-2xl border p-3.5 ${containerClass}`}>
      <View className="flex-row items-start">
        <AlertTriangle size={20} color={iconColor} className="mt-0.5" />
        <View className="ml-2.5 flex-1">
          <Text className={`font-sans-semibold text-sm ${titleClass}`}>{title}</Text>
          <Text className={`mt-0.5 font-sans text-xs ${titleClass}`}>{description}</Text>
          {onPressUpgrade ? (
            <TouchableOpacity
              onPress={onPressUpgrade}
              className="mt-2 min-h-[36px] self-start justify-center"
              accessibilityRole="button"
            >
              <Text className="font-sans-semibold text-xs text-primary">
                Upgrade / Renew Now
              </Text>
            </TouchableOpacity>
          ) : null}
        </View>
      </View>
    </View>
  );
}
