import {
  CalendarDays,
  CheckCircle2,
  ChevronRight,
  Circle,
  PhoneCall,
  Radio
} from 'lucide-react-native';
import React, { useMemo } from 'react';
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
import { WorkflowFlowCard, appLabel } from './WorkflowFlowCard';

function useLandingPalette(isDark: boolean) {
  return useMemo(
    () =>
      isDark
        ? {
            cardBg: 'rgba(22, 28, 42, 0.92)',
            cardBorder: 'rgba(96, 165, 250, 0.22)',
            muted: '#94A3B8',
            text: '#F8FAFC',
            soft: '#CBD5E1',
            green: '#22C55E',
            blue: '#3B82F6',
            orange: '#F97316',
            cyan: '#22D3EE',
            progressTrack: 'rgba(148, 163, 184, 0.22)',
            progressFill: '#22D3EE',
            countPillBg: 'rgba(15, 23, 42, 0.65)',
            countPillBorder: 'rgba(148, 163, 184, 0.35)'
          }
        : {
            cardBg: '#FFFFFF',
            cardBorder: '#E2E8F0',
            muted: '#64748B',
            text: '#0F172A',
            soft: '#475569',
            green: '#16A34A',
            blue: '#2563EB',
            orange: '#EA580C',
            cyan: '#0891B2',
            progressTrack: '#E2E8F0',
            progressFill: '#0891B2',
            countPillBg: '#F8FAFC',
            countPillBorder: '#E2E8F0'
          },
    [isDark]
  );
}

export interface AutomationsPanelProps {
  blueprint?: BusinessBlueprint | null;
  workflows: WorkflowListItem[];
  layout: 'horizontal' | 'vertical';
  /** Home empty-state landing chrome for automations strip. */
  landing?: boolean;
  onOpenWorkflow: (workflow: WorkflowListItem) => void;
  onChecklistItem: (item: BlueprintChecklistItem) => void;
  onSeeAll?: () => void;
}

export function SetupChecklist({
  items,
  onPressItem,
  landing = false
}: {
  items: BlueprintChecklistItem[];
  onPressItem: (item: BlueprintChecklistItem) => void;
  landing?: boolean;
}): React.JSX.Element | null {
  const { colors, isDark } = useAppTheme();
  const { rf } = useResponsiveScale();
  const landingColors = useLandingPalette(isDark);
  if (items.length === 0) return null;

  const doneCount = items.filter((i) => i.done).length;
  const pending = items.filter((i) => !i.done);
  const next = pending[0] ?? null;
  const progress = Math.round((doneCount / items.length) * 100);

  if (landing) {
    return (
      <View
        style={[
          styles.landingSetupCard,
          { backgroundColor: landingColors.cardBg, borderColor: landingColors.cardBorder }
        ]}
      >
        <Text style={[styles.landingSetupTitle, { fontSize: rf(13), color: landingColors.text }]}>
          Finish Setup ({doneCount}/{items.length})
          <Text style={[styles.landingSetupTitleMuted, { color: landingColors.muted }]}>
            {' '}
            • Activate Sales Autopilot
          </Text>
        </Text>

        <View style={styles.progressRow}>
          <View style={styles.progressMeta}>
            <Text
              style={[styles.progressLabel, { fontSize: rf(11.5), color: landingColors.soft }]}
            >
              {progress}% Complete
            </Text>
            <View
              style={[styles.progressTrack, { backgroundColor: landingColors.progressTrack }]}
            >
              <View
                style={[
                  styles.progressFill,
                  {
                    width: `${Math.max(progress, progress > 0 ? 6 : 0)}%`,
                    backgroundColor: landingColors.progressFill
                  }
                ]}
              />
            </View>
          </View>
          <View
            style={[
              styles.progressCountPill,
              {
                backgroundColor: landingColors.countPillBg,
                borderColor: landingColors.countPillBorder
              }
            ]}
          >
            <Text
              style={[styles.progressCountText, { fontSize: rf(10.5), color: landingColors.soft }]}
            >
              {doneCount} of {items.length} completed
            </Text>
          </View>
        </View>

        {next ? (
          <View style={styles.nextStepRow}>
            <Text
              style={[styles.nextStepText, { fontSize: rf(13), color: landingColors.text }]}
              numberOfLines={1}
            >
              🚀 Next step: {next.label.replace(/^Connect\s+/i, 'Connect ')}
            </Text>
            <TouchableOpacity
              activeOpacity={0.82}
              onPress={() => {
                lightTap();
                onPressItem(next);
              }}
              style={[styles.connectBtn, { backgroundColor: landingColors.blue }]}
              accessibilityRole="button"
              accessibilityLabel={`Connect ${next.label}`}
            >
              <Text style={[styles.connectBtnText, { fontSize: rf(12) }]}>Connect →</Text>
            </TouchableOpacity>
          </View>
        ) : (
          <Text
            style={[
              styles.nextStepText,
              { fontSize: rf(13), color: landingColors.green }
            ]}
          >
            ✓ Setup complete — Sales Autopilot is ready
          </Text>
        )}
      </View>
    );
  }

  if (pending.length === 0) return null;

  return (
    <View
      style={[
        styles.checklist,
        {
          backgroundColor: isDark ? '#1C1917' : '#FFFBEB',
          borderColor: isDark ? '#78350F' : '#FDE68A'
        }
      ]}
    >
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

function LandingWorkflowTile({
  workflow,
  onPress
}: {
  workflow: WorkflowListItem;
  onPress: () => void;
}): React.JSX.Element {
  const { isDark } = useAppTheme();
  const { rf } = useResponsiveScale();
  const landingColors = useLandingPalette(isDark);
  const isOn = workflow.status === 'ON';
  const isCall =
    /call/i.test(workflow.name) ||
    workflow.steps.some((s) => s.type === 'ai_call') ||
    workflow.templateKey.toLowerCase().includes('call');
  const badgeLabel = isOn ? (isCall ? 'Active' : 'Running') : workflow.status === 'WAITING_FOR_APP' ? 'Waiting' : 'Off';
  const badgeColor = isOn
    ? landingColors.green
    : workflow.status === 'WAITING_FOR_APP'
      ? landingColors.orange
      : landingColors.muted;

  const footer = isOn
    ? `${workflow.runsToday} ${isCall ? 'calls' : 'sent'} today${
        workflow.activeRuns > 0 ? ` • ${workflow.activeRuns} qualified` : isCall ? '' : ' • Ready for tomorrow'
      }`
    : workflow.missingApps.length
      ? `Needs ${workflow.missingApps.map(appLabel).join(' + ')}`
      : 'Turned off';

  return (
    <TouchableOpacity
      activeOpacity={0.82}
      onPress={() => {
        lightTap();
        onPress();
      }}
      style={[
        styles.landingTile,
        { backgroundColor: landingColors.cardBg, borderColor: landingColors.cardBorder }
      ]}
      accessibilityRole="button"
      accessibilityLabel={`${workflow.name}, ${badgeLabel}`}
    >
      <View style={styles.landingTileHeader}>
        <Text
          numberOfLines={2}
          style={[styles.landingTileTitle, { fontSize: rf(13), color: landingColors.text }]}
        >
          {workflow.name}
        </Text>
        <View
          style={[
            styles.landingBadge,
            { borderColor: `${badgeColor}66`, backgroundColor: `${badgeColor}1A` }
          ]}
        >
          <View style={[styles.landingBadgeDot, { backgroundColor: badgeColor }]} />
          <Text style={[styles.landingBadgeText, { fontSize: rf(10), color: badgeColor }]}>
            {badgeLabel}
          </Text>
        </View>
      </View>
      <Text
        numberOfLines={1}
        style={[styles.landingTileSub, { fontSize: rf(11), color: landingColors.muted }]}
      >
        {workflow.triggerLabel}
      </Text>
      <View style={styles.landingTileFooter}>
        <Text
          numberOfLines={2}
          style={[
            styles.landingTileFooterText,
            { fontSize: rf(10.5), color: landingColors.soft }
          ]}
        >
          {footer}
        </Text>
        {isCall ? (
          <View style={styles.landingTileIcons}>
            <PhoneCall size={14} strokeWidth={2.1} color={landingColors.cyan} />
            <Radio size={14} strokeWidth={2.1} color={landingColors.green} />
          </View>
        ) : (
          <View style={styles.landingTileIcons}>
            <CalendarDays size={14} strokeWidth={2.1} color={landingColors.blue} />
          </View>
        )}
      </View>
    </TouchableOpacity>
  );
}

export function AutomationsPanel({
  blueprint,
  workflows,
  layout,
  landing = false,
  onOpenWorkflow,
  onChecklistItem,
  onSeeAll
}: AutomationsPanelProps): React.JSX.Element {
  const { colors, isDark } = useAppTheme();
  const { rf } = useResponsiveScale();
  const landingColors = useLandingPalette(isDark);
  const onCount = blueprint?.workflows.on ?? workflows.filter((w) => w.status === 'ON').length;
  const totalCount = blueprint?.workflows.total ?? workflows.length;

  const sorted = useMemo(() => {
    return [...workflows].sort((a, b) => {
      const rank = (w: WorkflowListItem) =>
        w.status === 'ON' ? 0 : w.status === 'WAITING_FOR_APP' ? 1 : 2;
      return rank(a) - rank(b);
    });
  }, [workflows]);

  const featured = landing ? sorted.slice(0, 2) : sorted;

  if (landing) {
    return (
      <View style={styles.wrap}>
        <View style={styles.landingHeaderRow}>
          <View style={styles.headerLeft}>
            <View style={[styles.liveDot, { backgroundColor: landingColors.green }]} />
            <Text
              style={[styles.landingTitle, { fontSize: rf(16), color: landingColors.text }]}
            >
              Your Automations
            </Text>
          </View>
          {onSeeAll ? (
            <TouchableOpacity
              onPress={() => {
                lightTap();
                onSeeAll();
              }}
              hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
              accessibilityRole="button"
            >
              <Text style={[styles.landingSeeAll, { fontSize: rf(12) }]}>See all →</Text>
            </TouchableOpacity>
          ) : null}
        </View>

        {blueprint ? (
          <SetupChecklist items={blueprint.setupChecklist} onPressItem={onChecklistItem} landing />
        ) : null}

        {featured.length > 0 ? (
          <View style={styles.landingTilesRow}>
            {featured.map((w) => (
              <LandingWorkflowTile key={w.id} workflow={w} onPress={() => onOpenWorkflow(w)} />
            ))}
          </View>
        ) : null}
      </View>
    );
  }

  return (
    <View style={styles.wrap}>
      <View style={styles.headerRow}>
        <View style={styles.headerLeft}>
          <View style={[styles.liveDot, { backgroundColor: colors.accentGreen }]} />
          <Text style={[styles.title, { fontSize: rf(16), color: colors.textPrimary }]}>
            Your Automations
          </Text>
        </View>
        {onSeeAll ? (
          <TouchableOpacity
            onPress={onSeeAll}
            hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
            accessibilityRole="button"
          >
            <Text style={[styles.seeAll, { fontSize: rf(12) }]}>See all →</Text>
          </TouchableOpacity>
        ) : null}
      </View>
      <Text style={[styles.subtitle, { fontSize: rf(12), color: colors.textSecondary }]}>
        {blueprint
          ? `${onCount} Active • ${totalCount} Total${
              blueprint.industryLabel ? ` · ${blueprint.industryLabel}` : ''
            }`
          : `${onCount} Active • ${totalCount} Total`}
      </Text>

      {blueprint ? (
        <SetupChecklist items={blueprint.setupChecklist} onPressItem={onChecklistItem} />
      ) : null}

      {layout === 'horizontal' ? (
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={styles.hList}
        >
          {sorted.map((w) => (
            <WorkflowFlowCard
              key={w.id}
              name={w.name}
              triggerLabel={w.triggerLabel}
              status={w.status}
              missingApps={w.missingApps}
              steps={w.steps}
              runsToday={w.runsToday}
              activeRuns={w.activeRuns}
              width={270}
              onPress={() => onOpenWorkflow(w)}
            />
          ))}
        </ScrollView>
      ) : (
        <View style={styles.vList}>
          {sorted.map((w) => (
            <WorkflowFlowCard
              key={w.id}
              name={w.name}
              triggerLabel={w.triggerLabel}
              status={w.status}
              missingApps={w.missingApps}
              steps={w.steps}
              runsToday={w.runsToday}
              activeRuns={w.activeRuns}
              onPress={() => onOpenWorkflow(w)}
            />
          ))}
        </View>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: {
    gap: 10
  },
  headerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between'
  },
  landingHeaderRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between'
  },
  headerLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 7
  },
  liveDot: {
    width: 8,
    height: 8,
    borderRadius: 4
  },
  title: {
    fontFamily: FONT_FAMILY.bold,
    letterSpacing: -0.2
  },
  landingTitle: {
    fontFamily: FONT_FAMILY.bold,
    letterSpacing: -0.2
  },
  seeAll: {
    fontFamily: FONT_FAMILY.semibold,
    color: '#60A5FA'
  },
  landingSeeAll: {
    fontFamily: FONT_FAMILY.semibold,
    color: '#60A5FA'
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
  landingSetupCard: {
    borderRadius: 18,
    borderWidth: 1,
    padding: 14,
    gap: 12
  },
  landingSetupTitle: {
    fontFamily: FONT_FAMILY.bold
  },
  landingSetupTitleMuted: {
    fontFamily: FONT_FAMILY.medium
  },
  progressRow: {
    flexDirection: 'row',
    alignItems: 'flex-end',
    gap: 10
  },
  progressMeta: {
    flex: 1,
    gap: 6
  },
  progressLabel: {
    fontFamily: FONT_FAMILY.semibold
  },
  progressTrack: {
    height: 8,
    borderRadius: 4,
    overflow: 'hidden'
  },
  progressFill: {
    height: '100%',
    borderRadius: 4
  },
  progressCountPill: {
    borderRadius: 999,
    borderWidth: 1,
    paddingHorizontal: 10,
    paddingVertical: 5
  },
  progressCountText: {
    fontFamily: FONT_FAMILY.semibold
  },
  nextStepRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10
  },
  nextStepText: {
    flex: 1,
    fontFamily: FONT_FAMILY.semibold
  },
  connectBtn: {
    borderRadius: 999,
    paddingHorizontal: 14,
    paddingVertical: 8
  },
  connectBtnText: {
    fontFamily: FONT_FAMILY.bold,
    color: '#FFFFFF'
  },
  landingTilesRow: {
    flexDirection: 'row',
    gap: 10
  },
  landingTile: {
    flex: 1,
    borderRadius: 16,
    borderWidth: 1,
    padding: 12,
    gap: 8,
    minHeight: 118
  },
  landingTileHeader: {
    gap: 8
  },
  landingTileTitle: {
    fontFamily: FONT_FAMILY.bold,
    lineHeight: 17
  },
  landingBadge: {
    alignSelf: 'flex-start',
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    borderRadius: 999,
    borderWidth: 1,
    paddingHorizontal: 8,
    paddingVertical: 3
  },
  landingBadgeDot: {
    width: 6,
    height: 6,
    borderRadius: 3
  },
  landingBadgeText: {
    fontFamily: FONT_FAMILY.bold
  },
  landingTileSub: {
    fontFamily: FONT_FAMILY.medium
  },
  landingTileFooter: {
    marginTop: 'auto',
    flexDirection: 'row',
    alignItems: 'flex-end',
    justifyContent: 'space-between',
    gap: 6
  },
  landingTileFooterText: {
    flex: 1,
    fontFamily: FONT_FAMILY.medium,
    lineHeight: 15
  },
  landingTileIcons: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6
  },
  hList: {
    gap: 10,
    paddingRight: 4
  },
  vList: {
    gap: 10
  }
});
