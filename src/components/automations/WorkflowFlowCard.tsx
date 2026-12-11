import {
  Bell,
  ClipboardCheck,
  Clock,
  GitBranch,
  Megaphone,
  MessageCircle,
  PhoneCall,
  Plug,
  Sparkles,
  UserCheck,
  Zap
} from 'lucide-react-native';
import React from 'react';
import { StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { lightTap } from '../../native/haptics';
import { useResponsiveScale } from '../../theme/responsive';
import { FONT_FAMILY } from '../../theme/typography';
import { useAppTheme } from '../../theme/useAppTheme';
import type {
  WorkflowNodeType,
  WorkflowStatus,
  WorkflowStepSummary
} from '../../types/workflow.types';

const MAX_VISIBLE_NODES = 5;

const NODE_STYLE: Record<WorkflowNodeType, { color: string; Icon: typeof Zap }> = {
  send_whatsapp: { color: '#16A34A', Icon: MessageCircle },
  ai_message: { color: '#7C3AED', Icon: Sparkles },
  wait: { color: '#64748B', Icon: Clock },
  condition: { color: '#D97706', Icon: GitBranch },
  update_lead: { color: '#2563EB', Icon: UserCheck },
  create_task: { color: '#EA580C', Icon: ClipboardCheck },
  notify_owner: { color: '#0EA5E9', Icon: Bell },
  broadcast_whatsapp: { color: '#DB2777', Icon: Megaphone },
  app_action: { color: '#0F766E', Icon: Plug },
  ai_call: { color: '#9333EA', Icon: PhoneCall }
};

const APP_LABELS: Record<string, string> = {
  whatsapp: 'WhatsApp',
  meta_ads: 'Meta Ads',
  upi: 'UPI',
  ai_voice_call: 'AI Voice Call'
};

export function appLabel(appKey: string): string {
  return APP_LABELS[appKey] ?? appKey;
}

export function workflowStatusMeta(
  status: WorkflowStatus,
  missingApps: string[]
): { label: string; color: string; bg: string } {
  if (status === 'ON') return { label: 'Running', color: '#15803D', bg: '#DCFCE7' };
  if (status === 'WAITING_FOR_APP') {
    return {
      label: missingApps.length ? `Needs ${missingApps.map(appLabel).join(' + ')}` : 'Needs an app',
      color: '#B45309',
      bg: '#FEF3C7'
    };
  }
  return { label: 'Off', color: '#64748B', bg: '#F1F5F9' };
}

export function FlowNodeChain({
  triggerLabel,
  steps,
  dimmed
}: {
  triggerLabel: string;
  steps: Array<Pick<WorkflowStepSummary, 'id' | 'type' | 'label'>>;
  dimmed?: boolean;
}): React.JSX.Element {
  const { colors, isDark } = useAppTheme();
  const { rf } = useResponsiveScale();
  const visible = steps.slice(0, MAX_VISIBLE_NODES);
  const hidden = steps.length - visible.length;

  return (
    <View style={[styles.chainRow, dimmed ? styles.dimmed : undefined]}>
      <View style={[styles.triggerNode, { backgroundColor: isDark ? '#1E3A8A' : '#EFF6FF' }]}>
        <Zap size={12} strokeWidth={2.4} color="#2563EB" />
        <Text numberOfLines={1} style={[styles.triggerText, { fontSize: rf(10.5), color: isDark ? '#BFDBFE' : '#1D4ED8' }]}>
          {triggerLabel}
        </Text>
      </View>
      {visible.map((step) => {
        const style = NODE_STYLE[step.type] ?? NODE_STYLE.app_action;
        return (
          <React.Fragment key={step.id}>
            <View style={[styles.wire, { backgroundColor: colors.border }]} />
            <View
              style={[styles.stepNode, { borderColor: style.color, backgroundColor: isDark ? colors.elevated : '#FFFFFF' }]}
              accessibilityLabel={step.label}
            >
              <style.Icon size={13} strokeWidth={2.3} color={style.color} />
            </View>
          </React.Fragment>
        );
      })}
      {hidden > 0 ? (
        <>
          <View style={[styles.wire, { backgroundColor: colors.border }]} />
          <Text style={[styles.moreText, { fontSize: rf(10.5), color: colors.textMuted }]}>+{hidden}</Text>
        </>
      ) : null}
    </View>
  );
}

export interface WorkflowFlowCardProps {
  name: string;
  triggerLabel: string;
  status: WorkflowStatus;
  missingApps: string[];
  steps: WorkflowStepSummary[];
  runsToday: number;
  activeRuns: number;
  width?: number;
  onPress?: () => void;
}

export function WorkflowFlowCard({
  name,
  triggerLabel,
  status,
  missingApps,
  steps,
  runsToday,
  activeRuns,
  width,
  onPress
}: WorkflowFlowCardProps): React.JSX.Element {
  const { colors, isDark } = useAppTheme();
  const { rf } = useResponsiveScale();
  const meta = workflowStatusMeta(status, missingApps);

  return (
    <TouchableOpacity
      activeOpacity={0.8}
      onPress={() => {
        lightTap();
        onPress?.();
      }}
      style={[
        styles.card,
        { backgroundColor: isDark ? colors.elevated : '#FFFFFF', borderColor: colors.border },
        width ? { width } : undefined
      ]}
      accessibilityRole="button"
      accessibilityLabel={`${name}, ${meta.label}`}
    >
      <View style={styles.cardHeader}>
        <Text numberOfLines={2} style={[styles.cardTitle, { fontSize: rf(13), color: colors.textPrimary }]}>
          {name}
        </Text>
        <View style={[styles.statusPill, { backgroundColor: isDark ? '#27272A' : meta.bg }]}>
          <Text numberOfLines={1} style={[styles.statusText, { fontSize: rf(10), color: meta.color }]}>
            {meta.label}
          </Text>
        </View>
      </View>
      <FlowNodeChain triggerLabel={triggerLabel} steps={steps} dimmed={status !== 'ON'} />
      <Text style={[styles.footerText, { fontSize: rf(11), color: colors.textMuted }]}>
        {status === 'ON'
          ? `${runsToday} started today${activeRuns > 0 ? ` · ${activeRuns} in progress` : ''}`
          : status === 'WAITING_FOR_APP'
            ? 'Connect the app and this switches on by itself'
            : 'Turned off'}
      </Text>
    </TouchableOpacity>
  );
}

const styles = StyleSheet.create({
  card: {
    borderRadius: 16,
    borderWidth: 1,
    padding: 12,
    gap: 10
  },
  cardHeader: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    justifyContent: 'space-between',
    gap: 8
  },
  cardTitle: {
    flex: 1,
    fontFamily: FONT_FAMILY.semibold,
    lineHeight: 18
  },
  statusPill: {
    borderRadius: 999,
    paddingHorizontal: 8,
    paddingVertical: 3,
    maxWidth: 140,
    flexShrink: 0
  },
  statusText: {
    fontFamily: FONT_FAMILY.semibold
  },
  chainRow: {
    flexDirection: 'row',
    alignItems: 'center',
    flexWrap: 'nowrap'
  },
  dimmed: {
    opacity: 0.55
  },
  triggerNode: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    borderRadius: 8,
    paddingHorizontal: 7,
    paddingVertical: 5,
    maxWidth: 120,
    flexShrink: 1
  },
  triggerText: {
    fontFamily: FONT_FAMILY.semibold,
    flexShrink: 1
  },
  wire: {
    width: 10,
    height: 2,
    borderRadius: 1
  },
  stepNode: {
    width: 26,
    height: 26,
    borderRadius: 8,
    borderWidth: 1.5,
    alignItems: 'center',
    justifyContent: 'center'
  },
  moreText: {
    fontFamily: FONT_FAMILY.semibold,
    marginLeft: 2
  },
  footerText: {
    fontFamily: FONT_FAMILY.medium
  }
});
