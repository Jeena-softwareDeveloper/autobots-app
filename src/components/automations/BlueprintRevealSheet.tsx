import { CheckCircle2, Plug, Sparkles, Target } from 'lucide-react-native';
import React from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { useResponsiveScale } from '../../theme/responsive';
import { FONT_FAMILY } from '../../theme/typography';
import { useAppTheme } from '../../theme/useAppTheme';
import type { BusinessBlueprint, WorkflowListItem } from '../../types/workflow.types';
import { Button } from '../ui/Button';
import { ModalSheet } from '../ui/ModalSheet';
import { FlowNodeChain, appLabel } from './WorkflowFlowCard';

export interface BlueprintRevealSheetProps {
  visible: boolean;
  blueprint: BusinessBlueprint;
  workflows: WorkflowListItem[];
  businessName?: string | null;
  onClose: () => void;
}

export function BlueprintRevealSheet({
  visible,
  blueprint,
  workflows,
  businessName,
  onClose
}: BlueprintRevealSheetProps): React.JSX.Element {
  const { colors, isDark } = useAppTheme();
  const { rf } = useResponsiveScale();

  return (
    <ModalSheet
      visible={visible}
      title={`${businessName ? `${businessName}'s` : 'Your'} business autopilot`}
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
            Jeenu set this up for a {blueprint.industryLabel} business
          </Text>
        </View>
        <Text style={[styles.summary, { fontSize: rf(14), color: colors.textPrimary }]}>{blueprint.summary}</Text>
      </View>

      {blueprint.kpis.length > 0 ? (
        <View style={styles.section}>
          <View style={styles.rowCenter}>
            <Target size={15} color={colors.textSecondary} />
            <Text style={[styles.heading, { fontSize: rf(13), color: colors.textPrimary }]}>What I'll track for you</Text>
          </View>
          <View style={styles.kpiWrap}>
            {blueprint.kpis.map((kpi) => (
              <View key={kpi} style={[styles.kpiChip, { backgroundColor: isDark ? colors.elevated : '#F1F5F9' }]}>
                <Text style={[styles.kpiText, { fontSize: rf(11.5), color: colors.textSecondary }]}>{kpi}</Text>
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
            <Text style={[styles.flowName, { fontSize: rf(12.5), color: colors.textPrimary }]}>{w.name}</Text>
            <FlowNodeChain triggerLabel={w.triggerLabel} steps={w.steps} dimmed={w.status !== 'ON'} />
          </View>
        ))}
      </View>

      {blueprint.apps.length > 0 ? (
        <View style={styles.section}>
          <View style={styles.rowCenter}>
            <Plug size={15} color={colors.textSecondary} />
            <Text style={[styles.heading, { fontSize: rf(13), color: colors.textPrimary }]}>Apps that power it</Text>
          </View>
          {blueprint.apps.map((app) => (
            <View key={app.appKey} style={styles.appRow}>
              <CheckCircle2 size={15} color={app.connected ? '#16A34A' : colors.textMuted} />
              <Text style={[styles.appText, { fontSize: rf(12.5), color: colors.textSecondary }]}>
                <Text style={{ color: colors.textPrimary, fontFamily: FONT_FAMILY.semibold }}>{appLabel(app.appKey)}</Text>
                {app.connected ? ' · connected' : ` · ${app.reason}`}
              </Text>
            </View>
          ))}
        </View>
      ) : null}
    </ModalSheet>
  );
}

const styles = StyleSheet.create({
  section: {
    gap: 8,
    marginBottom: 18
  },
  rowCenter: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6
  },
  kicker: {
    fontFamily: FONT_FAMILY.semibold
  },
  summary: {
    fontFamily: FONT_FAMILY.medium,
    lineHeight: 21
  },
  heading: {
    fontFamily: FONT_FAMILY.bold
  },
  kpiWrap: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 6
  },
  kpiChip: {
    borderRadius: 999,
    paddingHorizontal: 10,
    paddingVertical: 5
  },
  kpiText: {
    fontFamily: FONT_FAMILY.medium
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
  appRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 8
  },
  appText: {
    flex: 1,
    fontFamily: FONT_FAMILY.medium,
    lineHeight: 18
  },
  footer: {
    paddingHorizontal: 20,
    paddingTop: 10,
    paddingBottom: 6
  }
});
