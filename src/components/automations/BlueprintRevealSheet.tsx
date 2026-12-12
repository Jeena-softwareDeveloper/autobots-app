import { BellRing, Bot, CheckCircle2, Clock3, Plug, Sparkles, Target, Zap } from 'lucide-react-native';
import React from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { useAssistantName } from '../../store/assistantNameStore';
import { useResponsiveScale } from '../../theme/responsive';
import { FONT_FAMILY } from '../../theme/typography';
import { useAppTheme } from '../../theme/useAppTheme';
import type { BlueprintChecklistItem, BusinessBlueprint, WorkflowListItem } from '../../types/workflow.types';
import { Button } from '../ui/Button';
import { ModalSheet } from '../ui/ModalSheet';
import { FlowNodeChain, appLabel } from './WorkflowFlowCard';

export interface BlueprintRevealSheetProps {
  visible: boolean;
  blueprint: BusinessBlueprint;
  workflows: WorkflowListItem[];
  businessName?: string | null;
  onClose: () => void;
  /** One-tap connect for a pending app (Meta Ads, WhatsApp, UPI). */
  onConnect?: (item: BlueprintChecklistItem) => void;
}

export function BlueprintRevealSheet({
  visible,
  blueprint,
  workflows,
  businessName,
  onClose,
  onConnect
}: BlueprintRevealSheetProps): React.JSX.Element {
  const { colors, isDark } = useAppTheme();
  const { rf } = useResponsiveScale();
  const assistantName = useAssistantName();
  const agent = blueprint.aiAgent;
  const pending = blueprint.setupChecklist.filter((item) => !item.done);
  const chipBg = isDark ? colors.elevated : '#F1F5F9';
  const cardBg = isDark ? colors.elevated : '#F8FAFC';

  return (
    <ModalSheet
      visible={visible}
      title={agent ? `${assistantName} is ready` : `${businessName ? `${businessName}'s` : 'Your'} business autopilot`}
      onClose={onClose}
      footer={
        <View style={styles.footer}>
          <Button label="Got it, run my business" fullWidth onPress={onClose} />
        </View>
      }
    >
      <View style={styles.section}>
        <View style={styles.rowCenter}>
          <Sparkles size={16} color="#7C3AED" strokeWidth={2.2} />
          <Text style={[styles.kicker, { fontSize: rf(12), color: '#7C3AED' }]}>
            {assistantName} set this up for {businessName ? `${businessName}, a` : 'a'} {blueprint.industryLabel} business
          </Text>
        </View>
        <Text style={[styles.summary, { fontSize: rf(14), color: colors.textPrimary }]}>{blueprint.summary}</Text>
      </View>

      {agent?.persona ? (
        <View style={[styles.card, { backgroundColor: cardBg, borderColor: colors.border }]}>
          <View style={styles.rowCenter}>
            <Bot size={15} color="#0052CC" />
            <Text style={[styles.heading, { fontSize: rf(13), color: colors.textPrimary }]}>Your AI sales agent</Text>
          </View>
          <Text style={[styles.body, { fontSize: rf(12.5), color: colors.textSecondary }]}>{agent.persona.role}</Text>
          <Text style={[styles.quote, { fontSize: rf(12.5), color: colors.textPrimary }]}>“{agent.persona.intro}”</Text>
          <View style={styles.chipWrap}>
            {[agent.businessProfile.brandTone, ...agent.persona.languages, agent.businessProfile.primaryGoalLabel].map(
              (tag) => (
                <View key={tag} style={[styles.chip, { backgroundColor: chipBg }]}>
                  <Text style={[styles.chipText, { fontSize: rf(11.5), color: colors.textSecondary }]}>{tag}</Text>
                </View>
              )
            )}
          </View>
          {agent.qualification ? (
            <Text style={[styles.body, { fontSize: rf(12), color: colors.textSecondary }]}>
              <Text style={styles.hot}>HOT</Text> {agent.qualification.hot[0] ?? ''}
            </Text>
          ) : null}
        </View>
      ) : null}

      {agent ? (
        <View style={styles.section}>
          <View style={styles.rowCenter}>
            <Clock3 size={15} color={colors.textSecondary} />
            <Text style={[styles.heading, { fontSize: rf(13), color: colors.textPrimary }]}>Lead follow-up schedule</Text>
          </View>
          {agent.followUpSchedule.map((step) => (
            <View key={step.step} style={styles.scheduleRow}>
              <Text style={[styles.scheduleDelay, { fontSize: rf(12), color: '#0052CC' }]}>{step.delay}</Text>
              <Text style={[styles.body, styles.flexOne, { fontSize: rf(12), color: colors.textSecondary }]}>{step.purpose}</Text>
            </View>
          ))}
          <View style={styles.rowCenter}>
            <BellRing size={14} color={colors.textSecondary} />
            <Text style={[styles.body, { fontSize: rf(12), color: colors.textSecondary }]}>
              {agent.dailyBriefing.label}
              {agent.dailyBriefing.status === 'ON' ? ' · on' : ''}
            </Text>
          </View>
        </View>
      ) : null}

      {blueprint.quickActions.length > 0 ? (
        <View style={styles.section}>
          <View style={styles.rowCenter}>
            <Zap size={15} color={colors.textSecondary} />
            <Text style={[styles.heading, { fontSize: rf(13), color: colors.textPrimary }]}>Quick actions on your home screen</Text>
          </View>
          <View style={styles.chipWrap}>
            {blueprint.quickActions.map((action) => (
              <View key={action.key ?? action.label} style={[styles.chip, { backgroundColor: chipBg }]}>
                <Text style={[styles.chipText, { fontSize: rf(11.5), color: colors.textSecondary }]}>{action.label}</Text>
              </View>
            ))}
          </View>
        </View>
      ) : null}

      {!agent && blueprint.kpis.length > 0 ? (
        <View style={styles.section}>
          <View style={styles.rowCenter}>
            <Target size={15} color={colors.textSecondary} />
            <Text style={[styles.heading, { fontSize: rf(13), color: colors.textPrimary }]}>What I'll track for you</Text>
          </View>
          <View style={styles.chipWrap}>
            {blueprint.kpis.map((kpi) => (
              <View key={kpi} style={[styles.chip, { backgroundColor: chipBg }]}>
                <Text style={[styles.chipText, { fontSize: rf(11.5), color: colors.textSecondary }]}>{kpi}</Text>
              </View>
            ))}
          </View>
        </View>
      ) : null}

      <View style={styles.section}>
        <Text style={[styles.heading, { fontSize: rf(13), color: colors.textPrimary }]}>
          {workflows.length} automations installed
        </Text>
        {workflows.map((w) => (
          <View key={w.id} style={[styles.flowRow, { borderColor: colors.border }]}>
            <Text style={[styles.flowName, { fontSize: rf(12.5), color: colors.textPrimary }]}>
              {w.name}
              <Text style={{ color: w.status === 'ON' ? '#16A34A' : colors.textMuted }}>
                {w.status === 'ON' ? ' · running' : w.status === 'WAITING_FOR_APP' ? ' · waiting for app' : ' · off'}
              </Text>
            </Text>
            <FlowNodeChain triggerLabel={w.triggerLabel} steps={w.steps} dimmed={w.status !== 'ON'} />
          </View>
        ))}
      </View>

      {pending.length > 0 ? (
        <View style={styles.section}>
          <View style={styles.rowCenter}>
            <Plug size={15} color={colors.textSecondary} />
            <Text style={[styles.heading, { fontSize: rf(13), color: colors.textPrimary }]}>
              {pending.length === 1 ? '1 tap left to go live' : `${pending.length} taps left to go fully live`}
            </Text>
          </View>
          {pending.map((item) => {
            const app = blueprint.apps.find((a) => a.appKey === item.appKey);
            return (
              <View key={item.key} style={styles.connectRow}>
                <Text style={[styles.body, styles.flexOne, { fontSize: rf(12), color: colors.textSecondary }]}>
                  <Text style={{ color: colors.textPrimary, fontFamily: FONT_FAMILY.semibold }}>{appLabel(item.appKey)}</Text>
                  {app?.reason ? ` · ${app.reason}` : ''}
                </Text>
                {onConnect ? (
                  <Button
                    label={item.action === 'ADD_UPI' ? 'Add' : 'Connect'}
                    variant={app?.required ? 'primary' : 'outline'}
                    onPress={() => onConnect(item)}
                  />
                ) : null}
              </View>
            );
          })}
        </View>
      ) : (
        <View style={[styles.section, styles.rowCenter]}>
          <CheckCircle2 size={15} color="#16A34A" />
          <Text style={[styles.body, { fontSize: rf(12.5), color: colors.textSecondary }]}>All apps connected. {assistantName} is fully live.</Text>
        </View>
      )}
    </ModalSheet>
  );
}

const styles = StyleSheet.create({
  section: {
    gap: 8,
    marginBottom: 18
  },
  card: {
    gap: 8,
    marginBottom: 18,
    borderWidth: 1,
    borderRadius: 14,
    padding: 12
  },
  rowCenter: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6
  },
  flexOne: {
    flex: 1
  },
  kicker: {
    fontFamily: FONT_FAMILY.semibold,
    flexShrink: 1
  },
  summary: {
    fontFamily: FONT_FAMILY.medium,
    lineHeight: 21
  },
  heading: {
    fontFamily: FONT_FAMILY.bold
  },
  body: {
    fontFamily: FONT_FAMILY.medium,
    lineHeight: 18
  },
  quote: {
    fontFamily: FONT_FAMILY.medium,
    fontStyle: 'italic',
    lineHeight: 19
  },
  hot: {
    color: '#DC2626',
    fontFamily: FONT_FAMILY.bold
  },
  chipWrap: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 6
  },
  chip: {
    borderRadius: 999,
    paddingHorizontal: 10,
    paddingVertical: 5
  },
  chipText: {
    fontFamily: FONT_FAMILY.medium
  },
  scheduleRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 10
  },
  scheduleDelay: {
    width: 78,
    fontFamily: FONT_FAMILY.bold
  },
  flowRow: {
    borderWidth: 1,
    borderRadius: 12,
    padding: 10,
    gap: 8
  },
  flowName: {
    fontFamily: FONT_FAMILY.semibold
  },
  connectRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10
  },
  footer: {
    paddingHorizontal: 20,
    paddingTop: 10,
    paddingBottom: 6
  }
});
