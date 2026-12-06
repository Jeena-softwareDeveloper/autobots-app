import { CheckCircle2 } from 'lucide-react-native';
import React from 'react';
import { Text, View } from 'react-native';
import { COLORS } from '../../config/theme';
import type { SubscriptionPlan } from '../../types/subscription.types';
import { formatPaiseToInr } from '../../utils/currency';
import { Badge } from '../ui/Badge';
import { Button } from '../ui/Button';
import { Card } from '../ui/Card';

export interface PlanCardProps {
  plan: SubscriptionPlan;
  isCurrentPlan: boolean;
  loading?: boolean;
  disabled?: boolean;
  onSelect: (plan: SubscriptionPlan) => void;
}

export function PlanCard({
  plan,
  isCurrentPlan,
  loading = false,
  disabled = false,
  onSelect
}: PlanCardProps): React.JSX.Element {
  const formattedPrice = formatPaiseToInr(plan.pricePaise);
  const features = Array.isArray(plan.featuresJson)
    ? plan.featuresJson.map(String)
    : [];

  return (
    <Card
      className={
        plan.isPopular
          ? 'border-primary/40 bg-surface'
          : 'border-border bg-surface'
      }
    >
      <View className="flex-row items-start justify-between gap-2">
        <View className="flex-1">
          <View className="flex-row flex-wrap items-center gap-2">
            <Text className="font-heading-bold text-lg text-ink">
              {plan.name}
            </Text>
            {plan.isPopular ? (
              <Badge label="Popular" tone="primary" />
            ) : null}
          </View>
          {plan.description ? (
            <Text className="mt-1 font-sans text-xs text-secondary">
              {plan.description}
            </Text>
          ) : null}
        </View>

        {isCurrentPlan ? <Badge label="Current Plan" tone="success" /> : null}
      </View>

      <View className="mt-3.5 flex-row items-baseline rounded-xl border border-border bg-canvas px-3.5 py-3">
        <Text className="font-heading-bold text-2xl text-ink">
          {formattedPrice}
        </Text>
        <Text className="ml-1.5 font-sans-medium text-xs text-secondary">
          / {plan.billingCycleDays} days
        </Text>
      </View>

      <View className="mt-3 flex-row flex-wrap gap-2">
        <View className="rounded-lg border border-border bg-canvas px-2.5 py-1.5">
          <Text className="font-sans text-[11px] text-secondary">
            Leads:{' '}
            <Text className="font-sans-semibold text-ink">
              {plan.monthlyLeadScrapeLimit.toLocaleString('en-IN')}
            </Text>
          </Text>
        </View>
        <View className="rounded-lg border border-border bg-canvas px-2.5 py-1.5">
          <Text className="font-sans text-[11px] text-secondary">
            AI Replies:{' '}
            <Text className="font-sans-semibold text-ink">
              {plan.monthlyAiReplyLimit.toLocaleString('en-IN')}
            </Text>
          </Text>
        </View>
        <View className="rounded-lg border border-border bg-canvas px-2.5 py-1.5">
          <Text className="font-sans text-[11px] text-secondary">
            Voice Bills:{' '}
            <Text className="font-sans-semibold text-ink">
              {plan.monthlyVoiceBillLimit.toLocaleString('en-IN')}
            </Text>
          </Text>
        </View>
        <View className="rounded-lg border border-border bg-canvas px-2.5 py-1.5">
          <Text className="font-sans text-[11px] text-secondary">
            DLT SMS:{' '}
            <Text className="font-sans-semibold text-ink">
              {plan.monthlySmsLimit.toLocaleString('en-IN')}
            </Text>
          </Text>
        </View>
      </View>

      {features.length > 0 ? (
        <View className="mt-3.5 gap-1.5">
          {features.map((item, idx) => (
            <View key={idx} className="flex-row items-center gap-2">
              <CheckCircle2 size={14} color={COLORS.success} />
              <Text className="flex-1 font-sans text-xs text-secondary">
                {item}
              </Text>
            </View>
          ))}
        </View>
      ) : null}

      <Button
        label={`Pay ${formattedPrice} & Activate`}
        variant={plan.isPopular ? 'primary' : 'outline'}
        loading={loading}
        disabled={disabled}
        onPress={() => onSelect(plan)}
        className="mt-4 min-h-[48px]"
      />
    </Card>
  );
}
