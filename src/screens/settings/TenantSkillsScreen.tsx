import type { NativeStackScreenProps } from '@react-navigation/native-stack';
import {
  useMutation,
  useQuery,
  useQueryClient
} from '@tanstack/react-query';
import {
  ChevronRight,
  Pencil,
  Plus,
  Sparkles,
  Trash2
} from 'lucide-react-native';
import React, { useMemo, useState } from 'react';
import {
  ScrollView,
  StyleSheet,
  Switch,
  Text,
  TouchableOpacity,
  View
} from 'react-native';
import { AppHeader } from '../../components/layout/AppHeader';
import { ScreenWrapper } from '../../components/layout/ScreenWrapper';
import {
  SETTINGS_BLUE,
  SettingsDivider,
  SettingsGroupCard,
  SettingsSectionLabel
} from '../../components/settings/SettingsPrimitives';
import { Button } from '../../components/ui/Button';
import { EmptyState } from '../../components/ui/EmptyState';
import { HeaderRefreshButton } from '../../components/ui/HeaderRefreshButton';
import { Input } from '../../components/ui/Input';
import { ModalSheet } from '../../components/ui/ModalSheet';
import { errorPulse, lightTap, successPulse } from '../../native/haptics';
import type { AppStackParamList } from '../../navigation/navigationTypes';
import { skillsService } from '../../services/skillsService';
import { useTenantStore } from '../../store/tenantStore';
import { useToastStore } from '../../store/toastStore';
import { useResponsiveScale } from '../../theme/responsive';
import { getStatusPalette } from '../../theme/statusTokens';
import { FONT_FAMILY } from '../../theme/typography';
import { useAppTheme } from '../../theme/useAppTheme';
import type {
  FormattedTenantSkill,
  SkillCategory
} from '../../types/tenant.types';

type Props = NativeStackScreenProps<AppStackParamList, 'TenantSkills'>;

const CATEGORIES: Array<{ value: SkillCategory; label: string }> = [
  { value: 'PRICING', label: 'Pricing' },
  { value: 'CATALOG', label: 'Catalog' },
  { value: 'FAQ', label: 'FAQ' },
  { value: 'POLICY', label: 'Policy' },
  { value: 'WORKFLOW', label: 'Workflow' }
];

export function TenantSkillsScreen({ navigation }: Props): React.JSX.Element {
  const queryClient = useQueryClient();
  const activeTenantId = useTenantStore((s) => s.activeTenantId);
  const showToast = useToastStore((s) => s.showToast);
  const { colors, isDark } = useAppTheme();
  const { rf } = useResponsiveScale();

  const [editorOpen, setEditorOpen] = useState(false);
  const [editingSkill, setEditingSkill] = useState<FormattedTenantSkill | null>(null);
  const [title, setTitle] = useState('');
  const [category, setCategory] = useState<SkillCategory>('WORKFLOW');
  const [customPrompt, setCustomPrompt] = useState('');
  const [formError, setFormError] = useState<string | null>(null);

  const skillsQuery = useQuery({
    queryKey: ['tenant-skills', activeTenantId],
    queryFn: () => skillsService.listSkills(),
    enabled: Boolean(activeTenantId),
    refetchOnMount: 'always',
    refetchInterval: 8000
  });

  const skills = skillsQuery.data ?? [];

  const { customSkills, coreSkills } = useMemo(() => {
    const custom: FormattedTenantSkill[] = [];
    const core: FormattedTenantSkill[] = [];
    for (const s of skills) {
      if (s.isCore) {
        core.push(s);
      } else {
        custom.push(s);
      }
    }
    return { customSkills: custom, coreSkills: core };
  }, [skills]);

  const invalidateSkills = (): void => {
    void queryClient.invalidateQueries({
      queryKey: ['tenant-skills', activeTenantId]
    });
  };

  const createMutation = useMutation({
    mutationFn: () =>
      skillsService.createSkill({
        title: title.trim(),
        category,
        customPrompt: customPrompt.trim(),
        isEnabled: true
      }),
    onSuccess: () => {
      successPulse();
      setEditorOpen(false);
      invalidateSkills();
      showToast({ type: 'success', message: 'Skill added' });
    },
    onError: (err: Error) => {
      errorPulse();
      setFormError(err.message);
    }
  });

  const updateMutation = useMutation({
    mutationFn: (vars: {
      skillId: string;
      payload: {
        title?: string;
        category?: SkillCategory;
        customPrompt?: string;
        isEnabled?: boolean;
      };
    }) => skillsService.updateSkill(vars.skillId, vars.payload),
    onSuccess: (_updated, vars) => {
      successPulse();
      if (editorOpen) {
        setEditorOpen(false);
      }
      invalidateSkills();
      void queryClient.invalidateQueries({
        queryKey: ['tenant-skill-detail', activeTenantId, vars.skillId]
      });
    },
    onError: (err: Error) => {
      errorPulse();
      showToast({ type: 'error', message: err.message });
    }
  });

  const deleteMutation = useMutation({
    mutationFn: (skillId: string) => skillsService.deleteSkill(skillId),
    onSuccess: () => {
      successPulse();
      invalidateSkills();
      showToast({ type: 'info', message: 'Skill deleted' });
    },
    onError: (err: Error) => {
      errorPulse();
      showToast({ type: 'error', message: err.message });
    }
  });

  const openCreateModal = (): void => {
    lightTap();
    setEditingSkill(null);
    setTitle('');
    setCategory('WORKFLOW');
    setCustomPrompt('');
    setFormError(null);
    setEditorOpen(true);
  };

  const openEditModal = (skill: FormattedTenantSkill): void => {
    lightTap();
    setEditingSkill(skill);
    setTitle(skill.title);
    setCategory(skill.category);
    setCustomPrompt(skill.customPrompt);
    setFormError(null);
    setEditorOpen(true);
  };

  const handleSubmitForm = (): void => {
    if (title.trim().length < 2) {
      setFormError('Enter a skill name (min 2 characters).');
      return;
    }
    if (customPrompt.trim().length < 5) {
      setFormError('Describe how the AI should work (min 5 characters).');
      return;
    }
    setFormError(null);

    if (editingSkill) {
      updateMutation.mutate({
        skillId: editingSkill.id,
        payload: {
          title: title.trim(),
          category,
          customPrompt: customPrompt.trim()
        }
      });
    } else {
      createMutation.mutate();
    }
  };

  const renderSkillRow = (
    skill: FormattedTenantSkill,
    isLast: boolean
  ): React.JSX.Element => {
    const palette = getStatusPalette(skill.isEnabled ? 'active' : 'off', isDark);

    return (
      <View key={skill.id}>
        <View style={styles.skillRow}>
          <TouchableOpacity
            activeOpacity={0.76}
            onPress={() => {
              lightTap();
              navigation.navigate('SkillDetail', {
                skillId: skill.id,
                title: skill.title
              });
            }}
            style={styles.rowTapLeft}
            accessibilityRole="button"
            accessibilityLabel={`Open ${skill.title} details`}
          >
            <View style={[styles.statusDot, { backgroundColor: palette.dotColor }]} />
            <View style={styles.rowTitleWrap}>
              <Text
                numberOfLines={1}
                style={[
                  styles.skillName,
                  { fontSize: rf(15), color: colors.textPrimary }
                ]}
              >
                {skill.title}
              </Text>
              <Text
                numberOfLines={1}
                style={[
                  styles.skillMeta,
                  { fontSize: rf(12), color: palette.color }
                ]}
              >
                {palette.label}
                {skill.sourceDocumentTitle
                  ? ` · ${skill.sourceDocumentTitle}`
                  : ''}
              </Text>
            </View>
            <ChevronRight size={16} color={colors.textMuted} />
          </TouchableOpacity>

          <View style={styles.rowActionsRight}>
            <Switch
              value={skill.isEnabled}
              disabled={updateMutation.isPending}
              onValueChange={(nextVal) => {
                lightTap();
                updateMutation.mutate({
                  skillId: skill.id,
                  payload: { isEnabled: nextVal }
                });
              }}
              trackColor={{ false: colors.border, true: '#93C5FD' }}
              thumbColor={skill.isEnabled ? SETTINGS_BLUE : '#FFFFFF'}
              accessibilityLabel={`Toggle ${skill.title}`}
            />

            <TouchableOpacity
              activeOpacity={0.76}
              onPress={() => openEditModal(skill)}
              style={[
                styles.smallIconBtn,
                { backgroundColor: isDark ? '#18181B' : '#F1F5F9' }
              ]}
              accessibilityRole="button"
              accessibilityLabel={`Edit ${skill.title}`}
            >
              <Pencil size={15} color={colors.textPrimary} />
            </TouchableOpacity>

            {!skill.isCore ? (
              <TouchableOpacity
                activeOpacity={0.76}
                disabled={deleteMutation.isPending}
                onPress={() => {
                  lightTap();
                  deleteMutation.mutate(skill.id);
                }}
                style={[
                  styles.smallIconBtn,
                  { backgroundColor: isDark ? '#2D1215' : '#FEF2F2' }
                ]}
                accessibilityRole="button"
                accessibilityLabel={`Delete ${skill.title}`}
              >
                <Trash2
                  size={15}
                  color={isDark ? '#F87171' : '#DC2626'}
                />
              </TouchableOpacity>
            ) : null}
          </View>
        </View>
        {!isLast ? <SettingsDivider /> : null}
      </View>
    );
  };

  return (
    <ScreenWrapper
      edges={['top', 'bottom']}
      noPadding
      header={
        <AppHeader
          variant="contextual"
          title="Skills"
          onBack={() => navigation.goBack()}
          rightAction={
            <View style={styles.headerActions}>
              <HeaderRefreshButton
                isRefreshing={skillsQuery.isFetching}
                onPress={() => void skillsQuery.refetch()}
                accessibilityLabel="Refresh skills"
              />
              <TouchableOpacity
                activeOpacity={0.78}
                onPress={openCreateModal}
                style={[
                  styles.addBtn,
                  { backgroundColor: isDark ? '#1E293B' : '#EFF6FF' }
                ]}
                accessibilityRole="button"
                accessibilityLabel="Add new skill"
              >
                <Plus
                  size={20}
                  strokeWidth={2.2}
                  color={isDark ? '#93C5FD' : SETTINGS_BLUE}
                />
              </TouchableOpacity>
            </View>
          }
        />
      }
    >
      <ScrollView
        style={styles.flexOne}
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
        overScrollMode="never"
      >
        {skillsQuery.isLoading ? (
          <SettingsGroupCard>
            {[0, 1, 2].map((idx) => (
              <View key={idx} style={styles.skeletonRow}>
                <View
                  style={[
                    styles.skeletonTitle,
                    { backgroundColor: isDark ? '#27272A' : '#E2E8F0' }
                  ]}
                />
              </View>
            ))}
          </SettingsGroupCard>
        ) : skillsQuery.isError ? (
          <SettingsGroupCard style={styles.errorCard}>
            <Text
              style={[
                styles.errorTitle,
                { fontSize: rf(15), color: colors.textPrimary }
              ]}
            >
              Unable to load skills
            </Text>
            <Button
              label="Retry"
              onPress={() => void skillsQuery.refetch()}
            />
          </SettingsGroupCard>
        ) : skills.length === 0 ? (
          <EmptyState
            card
            icon={<Sparkles size={26} color={SETTINGS_BLUE} />}
            title="No skills stored yet"
            description="Upload a price list or photo, or tap + to add an AI skill."
            actionLabel="Add Skill"
            onAction={openCreateModal}
          />
        ) : (
          <>
            {customSkills.length > 0 ? (
              <View style={styles.sectionBlock}>
                <SettingsSectionLabel label="Business & Price List Skills" />
                <SettingsGroupCard>
                  {customSkills.map((skill, idx) =>
                    renderSkillRow(skill, idx === customSkills.length - 1)
                  )}
                </SettingsGroupCard>
              </View>
            ) : null}

            {coreSkills.length > 0 ? (
              <View style={styles.sectionBlock}>
                <SettingsSectionLabel label="Core Skills" />
                <SettingsGroupCard>
                  {coreSkills.map((skill, idx) =>
                    renderSkillRow(skill, idx === coreSkills.length - 1)
                  )}
                </SettingsGroupCard>
              </View>
            ) : null}
          </>
        )}
      </ScrollView>

      <ModalSheet
        visible={editorOpen}
        title={editingSkill ? 'Edit Skill' : 'Add Skill'}
        onClose={() => {
          if (!createMutation.isPending && !updateMutation.isPending) {
            setEditorOpen(false);
          }
        }}
        footer={
          <Button
            label={editingSkill ? 'Save Changes' : 'Save Skill'}
            variant="primary"
            size="lg"
            fullWidth
            loading={createMutation.isPending || updateMutation.isPending}
            onPress={handleSubmitForm}
          />
        }
      >
        <View style={styles.modalBody}>
          <Input
            label="Skill Name"
            value={title}
            onChangeText={setTitle}
            placeholder="e.g. Discount & Delivery Rule"
          />

          <View style={styles.catField}>
            <Text
              style={[
                styles.catLabel,
                { fontSize: rf(13), color: colors.textPrimary }
              ]}
            >
              Category
            </Text>
            <View style={styles.catWrap}>
              {CATEGORIES.map((opt) => {
                const active = category === opt.value;
                return (
                  <TouchableOpacity
                    key={opt.value}
                    activeOpacity={0.8}
                    onPress={() => {
                      lightTap();
                      setCategory(opt.value);
                    }}
                    style={[
                      styles.catPill,
                      {
                        backgroundColor: active
                          ? SETTINGS_BLUE
                          : isDark
                            ? '#18181B'
                            : '#F1F5F9',
                        borderColor: active ? SETTINGS_BLUE : colors.border
                      }
                    ]}
                    accessibilityRole="button"
                    accessibilityState={{ selected: active }}
                  >
                    <Text
                      style={[
                        styles.catPillText,
                        {
                          fontSize: rf(12.5),
                          color: active ? '#FFFFFF' : colors.textSecondary
                        }
                      ]}
                    >
                      {opt.label}
                    </Text>
                  </TouchableOpacity>
                );
              })}
            </View>
          </View>

          <Input
            label="How should AI work / reply?"
            value={customPrompt}
            onChangeText={setCustomPrompt}
            multiline
            numberOfLines={5}
            placeholder="e.g. Always quote rates in INR and mention free local delivery above ₹2,000."
          />

          {formError ? (
            <Text style={[styles.formError, { fontSize: rf(12.5) }]}>
              {formError}
            </Text>
          ) : null}
        </View>
      </ModalSheet>
    </ScreenWrapper>
  );
}

const styles = StyleSheet.create({
  flexOne: {
    flex: 1
  },
  headerActions: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8
  },
  addBtn: {
    width: 44,
    height: 44,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center'
  },
  scrollContent: {
    paddingHorizontal: 16,
    paddingVertical: 16,
    gap: 18,
    paddingBottom: 32
  },
  sectionBlock: {
    gap: 8
  },
  skillRow: {
    minHeight: 62,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingLeft: 14,
    paddingRight: 10,
    paddingVertical: 10,
    gap: 8
  },
  rowTapLeft: {
    flex: 1,
    minHeight: 44,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10
  },
  statusDot: {
    width: 8,
    height: 8,
    borderRadius: 4,
    flexShrink: 0
  },
  rowTitleWrap: {
    flex: 1,
    gap: 2
  },
  skillName: {
    fontFamily: FONT_FAMILY.semibold
  },
  skillMeta: {
    fontFamily: FONT_FAMILY.medium
  },
  rowActionsRight: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    flexShrink: 0
  },
  smallIconBtn: {
    width: 40,
    height: 40,
    borderRadius: 10,
    alignItems: 'center',
    justifyContent: 'center'
  },
  skeletonRow: {
    paddingHorizontal: 14,
    paddingVertical: 18
  },
  skeletonTitle: {
    width: '60%',
    height: 16,
    borderRadius: 8
  },
  errorCard: {
    padding: 20,
    alignItems: 'center',
    gap: 10
  },
  errorTitle: {
    fontFamily: FONT_FAMILY.bold
  },
  modalBody: {
    gap: 14
  },
  catField: {
    gap: 8
  },
  catLabel: {
    fontFamily: FONT_FAMILY.semibold
  },
  catWrap: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8
  },
  catPill: {
    minHeight: 44,
    borderRadius: 999,
    borderWidth: 1,
    paddingHorizontal: 14,
    alignItems: 'center',
    justifyContent: 'center'
  },
  catPillText: {
    fontFamily: FONT_FAMILY.semibold
  },
  formError: {
    fontFamily: FONT_FAMILY.medium,
    color: '#DC2626'
  }
});
