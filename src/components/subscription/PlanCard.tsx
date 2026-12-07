import { CheckCircle2 } from 'lucide-react-native';
import React from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { useResponsiveScale } from '../../theme/responsive';
import { FONT_FAMILY } from '../../theme/typography';
import { useAppTheme } from '../../theme/useAppTheme';
import type { SubscriptionPlan } from '../../types/subscription.types';
import { formatPaiseToInr } from '../../utils/currency';
import { SettingsGroupCard } from '../settings/SettingsPrimitives';
import { Badge } from '../ui/Badge';
import { Button } from '../ui/Button';

export interface PlanCardProps {
  plan: SubscriptionPlan;
  isCurrentPlan: boolean;
  loading?: boolean;
  disabled?: boolean;
  onSelect: (plan: SubscriptionPlan) => void;
}

function resolveCycleSuffix(plan: SubscriptionPlan): string {
  const days = plan.durationDays ?? plan.billingCycleDays;
  if (plan.billingCycle === 'YEARLY' || days >= 360) {
    return '/ year';
  }
  if (plan.billingCycle === 'QUARTERLY' || (days >= 85 && days <= 95)) {
    return '/ 3 months';
  }
  if (plan.billingCycle === 'MONTHLY' || days === 30) {
    return '/ month';
  }
  return `/ ${days} days`;
}

export function PlanCard({
  plan,
  isCurrentPlan,
  loading = false,
  disabled = false,
  onSelect
}: PlanCardProps): React.JSX.Element {
  const { colors, isDark } = useAppTheme();
  const { rf } = useResponsiveScale();

  const resolvedPaise =
    plan.priceInr && plan.priceInr > 0
      ? String(plan.priceInr * 100)
      : plan.pricePaise;
  const formattedPrice = formatPaiseToInr(resolvedPaise);
  const badgeText =
    plan.badgeText?.trim() || (plan.isPopular ? 'Popular' : null);
  const features =
    Array.isArray(plan.features) && plan.features.length > 0
      ? plan.features
      : Array.isArray(plan.featuresJson)
        ? plan.featuresJson.map(String)
        : [];
  const cycleSuffix = resolveCycleSuffix(plan);

  return (
    <SettingsGroupCard
      style={
        badgeText
          ? {
              borderColor: isDark ? '#3B82F6' : '#93C5FD',
              padding: 16
            }
          : styles.cardPad
      }
    >
      <View style={styles.headerRow}>
        <View style={styles.titleWrap}>
          <View style={styles.nameBadgeRow}>
            <Text
              style={[
                styles.planName,
                { fontSize: rf(17), color: colors.textPrimary }
              ]}
            >
              {plan.name}
            </Text>
            {badgeText ? <Badge label={badgeText} tone="primary" /> : null}
          </View>
          {plan.description ? (
            <Text
              style={[
                styles.description,
                { fontSize: rf(12.5), color: colors.textSecondary }
              ]}
            >
              {plan.description}
            </Text>
          ) : null}
        </View>

        {isCurrentPlan ? <Badge label="Active" tone="success" /> : null}
      </View>

      <View
        style={[
          styles.priceBox,
          {
            backgroundColor: colors.canvas,
            borderColor: isDark ? '#27272A' : '#E2E8F0'
          }
        ]}
      >
        <Text
          style={[
            styles.priceAmount,
            { fontSize: rf(24), color: colors.textPrimary }
          ]}
        >
          {formattedPrice}
        </Text>
        <Text
          style={[
            styles.priceCycle,
            { fontSize: rf(13.5), color: colors.textSecondary }
          ]}
        >
          {cycleSuffix}
        </Text>
        {plan.priceUsd ? (
          <Text
            style={[
              styles.usdNote,
              { fontSize: rf(12), color: colors.textMuted }
            ]}
          >
            (${plan.priceUsd})
          </Text>
        ) : null}
      </View>

      {features.length > 0 ? (
        <View style={styles.featuresList}>
          {features.map((item, idx) => (
            <View key={idx} style={styles.featureRow}>
              <CheckCircle2
                size={15}
                strokeWidth={2.1}
                color={isDark ? '#4ADE80' : '#16A34A'}
              />
              <Text
                style={[
                  styles.featureText,
                  { fontSize: rf(13), color: colors.textSecondary }
                ]}
              >
                {item}
              </Text>
            </View>
          ))}
        </View>
      ) : null}

      <Button
        label={isCurrentPlan ? `Renew Now · ${formattedPrice}` : 'Upgrade Now'}
        variant="primary"
        fullWidth
        loading={loading}
        disabled={disabled}
        onPress={() => onSelect(plan)}
        style={styles.ctaButton}
      />
    </SettingsGroupCard>
  );
}

const styles = StyleSheet.create({
  cardPad: {
    padding: 16
  },
  headerRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    justifyContent: 'space-between',
    gap: 10
  },
  titleWrap: {
    flex: 1
  },
  nameBadgeRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    alignItems: 'center',
    gap: 8
  },
  planName: {
    fontFamily: FONT_FAMILY.bold
  },
  description: {
    marginTop: 4,
    fontFamily: FONT_FAMILY.regular,
    lineHeight: 18
  },
  priceBox: {
    marginTop: 14,
    flexDirection: 'row',
    alignItems: 'baseline',
    borderRadius: 12,
    borderWidth: 1,
    paddingHorizontal: 14,
    paddingVertical: 12
  },
  priceAmount: {
    fontFamily: FONT_FAMILY.bold,
    letterSpacing: -0.4,
    fontVariant: ['tabular-nums']
  },
  priceCycle: {
    marginLeft: 6,
    fontFamily: FONT_FAMILY.medium
  },
  usdNote: {
    marginLeft: 8,
    fontFamily: FONT_FAMILY.medium
  },
  featuresList: {
    marginTop: 14,
    gap: 8
  },
  featureRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8
  },
  featureText: {
    flex: 1,
    fontFamily: FONT_FAMILY.regular
  },
  ctaButton: {
    marginTop: 16
  }
});
