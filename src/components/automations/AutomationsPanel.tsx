import { CheckCircle2, ChevronRight, Circle, Workflow } from 'lucide-react-native';
import React from 'react';
import { ScrollView, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { lightTap } from '../../native/haptics';
import { useResponsiveScale } from '../../theme/responsive';
import { FONT_FAMILY } from '../../theme/typography';
import { useAppTheme } from '../../theme/useAppTheme';
import type {
  BlueprintChecklistItem,
  BusinessBlueprint,
  WorkflowListItem
} from '../../types/workflow.types';
import { WorkflowFlowCard } from './WorkflowFlowCard';

export interface AutomationsPanelProps {
  blueprint?: BusinessBlueprint | null;
  workflows: WorkflowListItem[];
  layout: 'horizontal' | 'vertical';
  onOpenWorkflow: (workflow: WorkflowListItem) => void;
  onChecklistItem: (item: BlueprintChecklistItem) => void;
  onSeeAll?: () => void;
}

export function SetupChecklist({
  items,
  onPressItem
}: {
  items: BlueprintChecklistItem[];
  onPressItem: (item: BlueprintChecklistItem) => void;
}): React.JSX.Element | null {
  const { colors, isDark } = useAppTheme();
  const { rf } = useResponsiveScale();
  const pending = items.filter((i) => !i.done);
  if (items.length === 0 || pending.length === 0) return null;
  const doneCount = items.length - pending.length;

  return (
    <View style={[styles.checklist, { backgroundColor: isDark ? '#1C1917' : '#FFFBEB', borderColor: isDark ? '#78350F' : '#FDE68A' }]}>
      <Text style={[styles.checklistTitle, { fontSize: rf(12.5), color: colors.textPrimary }]}>
        Finish setup ({doneCount}/{items.length}) to switch on every automation
      </Text>
      {items.map((item) => (
        <TouchableOpacity
          key={item.key}
          activeOpacity={0.75}
          disabled={item.done}
          onPress={() => {
            lightTap();
            onPressItem(item);
          }}
          style={styles.checklistRow}
          accessibilityRole="button"
          accessibilityState={{ checked: item.done }}
        >
          {item.done ? (
            <CheckCircle2 size={16} strokeWidth={2.2} color="#16A34A" />
          ) : (
            <Circle size={16} strokeWidth={2} color="#D97706" />
          )}
          <Text
            style={[
              styles.checklistLabel,
              { fontSize: rf(12.5), color: item.done ? colors.textMuted : colors.textPrimary },
              item.done ? styles.strike : undefined
            ]}
          >
            {item.label}
          </Text>
          {!item.done ? <ChevronRight size={14} color={colors.textMuted} /> : null}
        </TouchableOpacity>
      ))}
    </View>
  );
}

export function AutomationsPanel({
  blueprint,
  workflows,
  layout,
  onOpenWorkflow,
  onChecklistItem,
  onSeeAll
}: AutomationsPanelProps): React.JSX.Element {
  const { colors } = useAppTheme();
  const { rf } = useResponsiveScale();
  const onCount = workflows.filter((w) => w.status === 'ON').length;
  const sorted = [...workflows].sort((a, b) => {
    const rank = (w: WorkflowListItem) => (w.status === 'ON' ? 0 : w.status === 'WAITING_FOR_APP' ? 1 : 2);
    return rank(a) - rank(b);
  });

  const cards = sorted.map((w) => (
    <WorkflowFlowCard
      key={w.id}
      name={w.name}
      triggerLabel={w.triggerLabel}
      status={w.status}
      missingApps={w.missingApps}
      steps={w.steps}
      runsToday={w.runsToday}
      activeRuns={w.activeRuns}
      width={layout === 'horizontal' ? 270 : undefined}
      onPress={() => onOpenWorkflow(w)}
    />
  ));

  return (
    <View style={styles.wrap}>
      <View style={styles.headerRow}>
        <View style={styles.headerLeft}>
          <Workflow size={16} strokeWidth={2.2} color="#2563EB" />
          <Text style={[styles.title, { fontSize: rf(16), color: colors.textPrimary }]}>Your Automations</Text>
        </View>
        {onSeeAll ? (
          <TouchableOpacity onPress={onSeeAll} hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }} accessibilityRole="button">
            <Text style={[styles.seeAll, { fontSize: rf(12) }]}>See all</Text>
          </TouchableOpacity>
        ) : null}
      </View>
      <Text style={[styles.subtitle, { fontSize: rf(12), color: colors.textSecondary }]}>
        {blueprint
          ? `${blueprint.industryLabel} · ${onCount} of ${workflows.length} running · ${blueprint.workflows.actionsToday} actions today`
          : `${onCount} of ${workflows.length} running`}
      </Text>

      {blueprint ? <SetupChecklist items={blueprint.setupChecklist} onPressItem={onChecklistItem} /> : null}

      {layout === 'horizontal' ? (
        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.hList}>
          {cards}
        </ScrollView>
      ) : (
        <View style={styles.vList}>{cards}</View>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: {
    gap: 8
  },
  headerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between'
  },
  headerLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6
  },
  title: {
    fontFamily: FONT_FAMILY.bold,
    letterSpacing: -0.2
  },
  seeAll: {
    fontFamily: FONT_FAMILY.semibold,
    color: '#2563EB'
  },
  subtitle: {
    fontFamily: FONT_FAMILY.medium,
    marginTop: -4
  },
  checklist: {
    borderRadius: 14,
    borderWidth: 1,
    padding: 12,
    gap: 8
  },
  checklistTitle: {
    fontFamily: FONT_FAMILY.semibold
  },
  checklistRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    minHeight: 32
  },
  checklistLabel: {
    flex: 1,
    fontFamily: FONT_FAMILY.medium
  },
  strike: {
    textDecorationLine: 'line-through'
  },
  hList: {
    gap: 10,
    paddingRight: 4
  },
  vList: {
    gap: 10
  }
});
