import { BellRing, CheckCircle2, ShieldCheck, Sparkles } from 'lucide-react-native';
import React from 'react';
import { ActivityIndicator, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { lightTap } from '../../native/haptics';
import { useAssistantName } from '../../store/assistantNameStore';
import { useResponsiveScale } from '../../theme/responsive';
import { FONT_FAMILY } from '../../theme/typography';
import { useAppTheme } from '../../theme/useAppTheme';
import type { AutopilotCardAction, AutopilotCardData } from '../../types/workflow.types';

const TIER_META: Record<AutopilotCardData['tier'], { label: string; color: string; Icon: typeof Sparkles }> = {
  APPROVAL: { label: 'Needs your OK', color: '#D97706', Icon: ShieldCheck },
  INFO: { label: '{assistant} noticed', color: '#2563EB', Icon: BellRing },
  AUTO: { label: 'Done automatically', color: '#16A34A', Icon: Sparkles }
};

const RESOLVED_LABEL: Partial<Record<AutopilotCardData['status'], string>> = {
  APPROVED: 'Approved',
  EXECUTED: 'Done',
  DONE: 'Done',
  DISMISSED: 'Dismissed',
  SNOOZED: 'Snoozed — will remind you later'
};

export interface AutopilotCardProps {
  data: AutopilotCardData;
  busyActionId?: string | null;
  onAction: (action: AutopilotCardAction) => void;
}

export function AutopilotCard({ data, busyActionId, onAction }: AutopilotCardProps): React.JSX.Element {
  const { colors, isDark } = useAppTheme();
  const { rf } = useResponsiveScale();
  const assistantName = useAssistantName();
  const tier = TIER_META[data.tier] ?? TIER_META.INFO;
  const resolved = data.status !== 'NEW' ? RESOLVED_LABEL[data.status] ?? data.status : null;
  const actions = Array.isArray(data.actions) ? data.actions : [];

  return (
    <View
      style={[
        styles.card,
        {
          backgroundColor: isDark ? colors.elevated : '#FFFFFF',
          borderColor: data.tier === 'APPROVAL' && !resolved ? (isDark ? '#78350F' : '#FDE68A') : colors.border
        }
      ]}
    >
      <View style={styles.tierRow}>
        <tier.Icon size={13} strokeWidth={2.3} color={tier.color} />
        <Text style={[styles.tierText, { fontSize: rf(11), color: tier.color }]}>{tier.label.replace('{assistant}', assistantName)}</Text>
      </View>
      <Text style={[styles.title, { fontSize: rf(14.5), color: colors.textPrimary }]}>{data.title}</Text>
      {data.body ? (
        <Text style={[styles.body, { fontSize: rf(13), color: colors.textSecondary }]}>{data.body}</Text>
      ) : null}

      {resolved ? (
        <View style={styles.resolvedRow}>
          <CheckCircle2 size={14} color={colors.textMuted} />
          <Text style={[styles.resolvedText, { fontSize: rf(12), color: colors.textMuted }]}>{resolved}</Text>
        </View>
      ) : actions.length > 0 ? (
        <View style={styles.actionsRow}>
          {actions.map((action) => {
            const primary = action.type === 'APPROVE' || (action === actions[0] && action.type !== 'DISMISS');
            const busy = busyActionId === action.id;
            return (
              <TouchableOpacity
                key={action.id}
                activeOpacity={0.8}
                disabled={Boolean(busyActionId)}
                onPress={() => {
                  lightTap();
                  onAction(action);
                }}
                style={[
                  styles.actionBtn,
                  primary
                    ? { backgroundColor: '#2563EB', borderColor: '#2563EB' }
                    : { backgroundColor: 'transparent', borderColor: colors.border },
                  busyActionId && !busy ? styles.actionDisabled : undefined
                ]}
                accessibilityRole="button"
                accessibilityLabel={action.label}
              >
                {busy ? (
                  <ActivityIndicator size="small" color={primary ? '#FFFFFF' : colors.textPrimary} />
                ) : (
                  <Text
                    numberOfLines={1}
                    style={[styles.actionText, { fontSize: rf(12.5), color: primary ? '#FFFFFF' : colors.textPrimary }]}
                  >
                    {action.label}
                  </Text>
                )}
              </TouchableOpacity>
            );
          })}
        </View>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    borderRadius: 16,
    borderWidth: 1,
    padding: 14,
    gap: 6
  },
  tierRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5
  },
  tierText: {
    fontFamily: FONT_FAMILY.semibold,
    textTransform: 'uppercase',
    letterSpacing: 0.4
  },
  title: {
    fontFamily: FONT_FAMILY.bold,
    lineHeight: 20
  },
  body: {
    fontFamily: FONT_FAMILY.medium,
    lineHeight: 19
  },
  actionsRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
    marginTop: 6
  },
  actionBtn: {
    borderRadius: 999,
    borderWidth: 1,
    paddingHorizontal: 14,
    paddingVertical: 8,
    minHeight: 36,
    minWidth: 72,
    alignItems: 'center',
    justifyContent: 'center'
  },
  actionDisabled: {
    opacity: 0.5
  },
  actionText: {
    fontFamily: FONT_FAMILY.semibold
  },
  resolvedRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    marginTop: 4
  },
  resolvedText: {
    fontFamily: FONT_FAMILY.medium
  }
});
