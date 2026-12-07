import { AlertTriangle } from 'lucide-react-native';
import React from 'react';
import { Text, TouchableOpacity, View } from 'react-native';
import { COLORS } from '../../config/theme';
import { useTenantStore } from '../../store/tenantStore';
import { useResponsiveScale } from '../../theme/responsive';
import { useAppTheme } from '../../theme/useAppTheme';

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
  const { isDark } = useAppTheme();
  const { rf } = useResponsiveScale();

  const ratio =
    typeof used === 'number' && typeof limit === 'number' && limit > 0
      ? used / limit
      : 0;
  const nearOrAtLimit = ratio >= 0.8;

  if (!planLocked && !nearOrAtLimit) {
    return null;
  }

  const isCritical = planLocked || ratio >= 1;
  const containerStyle = isCritical
    ? {
        backgroundColor: isDark ? '#450A0A' : '#FEF2F2',
        borderColor: isDark ? '#B91C1C' : '#FECACA'
      }
    : {
        backgroundColor: isDark ? '#451A03' : '#FFF7ED',
        borderColor: isDark ? '#B45309' : '#FED7AA'
      };
  const titleColor = isCritical
    ? isDark
      ? '#FECACA'
      : '#7F1D1D'
    : isDark
      ? '#FED7AA'
      : '#7C2D12';
  const iconColor = isCritical
    ? isDark
      ? '#F87171'
      : COLORS.danger
    : isDark
      ? '#FBBF24'
      : COLORS.warning;

  const title = planLocked
    ? 'Workspace Plan Inactive'
    : ratio >= 1
      ? `${metricLabel ?? 'Monthly Bot'} Quota Reached`
      : `${metricLabel ?? 'Monthly Bot'} Quota Nearly Full`;

  const description = planLocked
    ? 'Your business plan is suspended or expired. Contact support or renew to continue automated bot actions.'
    : `Used ${used ?? 0} of ${limit ?? 0} this month.`;

  return (
    <View style={containerStyle} className="rounded-2xl border p-3.5">
      <View className="flex-row items-start">
        <AlertTriangle size={20} color={iconColor} className="mt-0.5" />
        <View className="ml-2.5 flex-1">
          <Text
            style={{ fontSize: rf(14), color: titleColor }}
            className="font-sans-semibold"
          >
            {title}
          </Text>
          <Text
            style={{ fontSize: rf(12.5), color: titleColor }}
            className="mt-0.5 font-sans"
          >
            {description}
          </Text>
          {onPressUpgrade ? (
            <TouchableOpacity
              onPress={onPressUpgrade}
              className="mt-2 min-h-[36px] self-start justify-center"
              accessibilityRole="button"
            >
              <Text
                style={{ fontSize: rf(13) }}
                className="font-sans-semibold text-primary"
              >
                Upgrade / Renew Now
              </Text>
            </TouchableOpacity>
          ) : null}
        </View>
      </View>
    </View>
  );
}
