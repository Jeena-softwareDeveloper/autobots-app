import type { NativeStackScreenProps } from '@react-navigation/native-stack';
import {
  useMutation,
  useQuery,
  useQueryClient
} from '@tanstack/react-query';
import { FileText, Pencil, Trash2 } from 'lucide-react-native';
import React, { useState } from 'react';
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
  SettingsGroupCard,
  SettingsSectionLabel
} from '../../components/settings/SettingsPrimitives';
import { Button } from '../../components/ui/Button';
import { HeaderRefreshButton } from '../../components/ui/HeaderRefreshButton';
import { Input } from '../../components/ui/Input';
import { Loader } from '../../components/ui/Loader';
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
import type { SkillCategory } from '../../types/tenant.types';
import { formatShortDate } from '../../utils/date';

type Props = NativeStackScreenProps<AppStackParamList, 'SkillDetail'>;

const CATEGORIES: Array<{ value: SkillCategory; label: string }> = [
  { value: 'PRICING', label: 'Pricing' },
  { value: 'CATALOG', label: 'Catalog' },
  { value: 'FAQ', label: 'FAQ' },
  { value: 'POLICY', label: 'Policy' },
  { value: 'WORKFLOW', label: 'Workflow' }
];

export function SkillDetailScreen({
  navigation,
  route
}: Props): React.JSX.Element {
  const { skillId, title: initialTitle } = route.params;
  const queryClient = useQueryClient();
  const activeTenantId = useTenantStore((s) => s.activeTenantId);
  const showToast = useToastStore((s) => s.showToast);
  const { colors, isDark } = useAppTheme();
  const { rf } = useResponsiveScale();

  const [editOpen, setEditOpen] = useState(false);
  const [editTitle, setEditTitle] = useState('');
  const [editCategory, setEditCategory] = useState<SkillCategory>('WORKFLOW');
  const [editPrompt, setEditPrompt] = useState('');
  const [formError, setFormError] = useState<string | null>(null);

  const detailQuery = useQuery({
    queryKey: ['tenant-skill-detail', activeTenantId, skillId],
    queryFn: () => skillsService.getSkillDetail(skillId),
    enabled: Boolean(activeTenantId && skillId),
    refetchOnMount: 'always'
  });

  const updateMutation = useMutation({
    mutationFn: (payload: {
      title?: string;
      category?: SkillCategory;
      customPrompt?: string;
      isEnabled?: boolean;
    }) => skillsService.updateSkill(skillId, payload),
    onSuccess: () => {
      successPulse();
      setEditOpen(false);
      void Promise.all([
        queryClient.invalidateQueries({
          queryKey: ['tenant-skill-detail', activeTenantId, skillId]
        }),
        queryClient.invalidateQueries({
          queryKey: ['tenant-skills', activeTenantId]
        })
      ]);
      showToast({ type: 'success', message: 'Skill updated' });
    },
    onError: (err: Error) => {
      errorPulse();
      setFormError(err.message);
      showToast({ type: 'error', message: err.message });
    }
  });

  const deleteMutation = useMutation({
    mutationFn: () => skillsService.deleteSkill(skillId),
    onSuccess: () => {
      successPulse();
      void queryClient.invalidateQueries({
        queryKey: ['tenant-skills', activeTenantId]
      });
      showToast({ type: 'info', message: 'Skill deleted' });
      navigation.goBack();
    },
    onError: (err: Error) => {
      errorPulse();
      showToast({ type: 'error', message: err.message });
    }
  });

  const detail = detailQuery.data;
  const skill = detail?.skill;
  const palette = getStatusPalette(skill?.isEnabled ? 'active' : 'off', isDark);
  const table = detail?.table ?? null;
  const notes = detail?.notes ?? [];
  const sourceDoc = detail?.sourceDocument ?? null;
  const multiColumnTable = Boolean(table && table.headers.length > 2);

  const openEditor = (): void => {
    if (!skill) {
      return;
    }
    lightTap();
    setEditTitle(skill.title);
    setEditCategory(skill.category);
    setEditPrompt(skill.customPrompt);
    setFormError(null);
    setEditOpen(true);
  };

  const renderTableRows = (headers: string[], rows: string[][]): React.JSX.Element => {
    const useWideWidth = headers.length > 2;
    return (
      <View>
        <View
          style={[
            styles.tableHeaderRow,
            {
              backgroundColor: isDark ? '#18181B' : '#F1F5F9',
              borderBottomColor: colors.border
            }
          ]}
        >
          {headers.map((head, colIdx) => (
            <View
              key={`${head}-${colIdx}`}
              style={[
                useWideWidth
                  ? styles.tableCellWide
                  : colIdx === headers.length - 1
                    ? styles.tableCellRight
                    : styles.tableCellMain,
                colIdx < headers.length - 1 && {
                  borderRightWidth: StyleSheet.hairlineWidth,
                  borderRightColor: colors.border
                }
              ]}
            >
              <Text
                style={[
                  styles.tableHeaderText,
                  {
                    fontSize: rf(12.5),
                    color: colors.textPrimary,
                    textAlign:
                      !useWideWidth && colIdx === headers.length - 1
                        ? 'right'
                        : 'left'
                  }
                ]}
              >
                {head}
              </Text>
            </View>
          ))}
        </View>

        {rows.map((row, rowIdx) => (
          <View
            key={`row-${rowIdx}`}
            style={[
              styles.tableBodyRow,
              {
                backgroundColor:
                  rowIdx % 2 === 1
                    ? isDark
                      ? '#121216'
                      : '#FAFBFD'
                    : colors.surface,
                borderBottomColor: colors.border,
                borderBottomWidth:
                  rowIdx === rows.length - 1 ? 0 : StyleSheet.hairlineWidth
              }
            ]}
          >
            {headers.map((_, colIdx) => {
              const cellValue = row[colIdx] ?? '';
              const isPriceCol = !useWideWidth && colIdx === headers.length - 1;
              return (
                <View
                  key={`cell-${rowIdx}-${colIdx}`}
                  style={[
                    useWideWidth
                      ? styles.tableCellWide
                      : isPriceCol
                        ? styles.tableCellRight
                        : styles.tableCellMain,
                    colIdx < headers.length - 1 && {
                      borderRightWidth: StyleSheet.hairlineWidth,
                      borderRightColor: colors.border
                    }
                  ]}
                >
                  <Text
                    style={[
                      isPriceCol ? styles.tablePriceText : styles.tableCellText,
                      {
                        fontSize: rf(13.5),
                        color: colors.textPrimary,
                        textAlign: isPriceCol ? 'right' : 'left'
                      }
                    ]}
                  >
                    {cellValue || '—'}
                  </Text>
                </View>
              );
            })}
          </View>
        ))}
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
          title={skill?.title ?? initialTitle}
          onBack={() => navigation.goBack()}
          rightAction={
            <View style={styles.headerRight}>
              <HeaderRefreshButton
                isRefreshing={detailQuery.isFetching}
                onPress={() => void detailQuery.refetch()}
                accessibilityLabel="Refresh skill details"
              />
              {skill ? (
                <TouchableOpacity
                  activeOpacity={0.78}
                  onPress={openEditor}
                  style={[
                    styles.headerIconBtn,
                    { backgroundColor: isDark ? '#18181B' : '#F1F5F9' }
                  ]}
                  accessibilityRole="button"
                  accessibilityLabel="Edit skill"
                >
                  <Pencil size={17} color={colors.textPrimary} />
                </TouchableOpacity>
              ) : null}
            </View>
          }
        />
      }
    >
      {detailQuery.isLoading ? (
        <Loader label="Loading skill details..." />
      ) : detailQuery.isError || !skill ? (
        <View style={styles.errorWrap}>
          <SettingsGroupCard style={styles.errorCard}>
            <Text
              style={[
                styles.errorTitle,
                { fontSize: rf(15), color: colors.textPrimary }
              ]}
            >
              Unable to load skill details
            </Text>
            <Button label="Retry" onPress={() => void detailQuery.refetch()} />
          </SettingsGroupCard>
        </View>
      ) : (
        <ScrollView
          style={styles.flexOne}
          contentContainerStyle={styles.scrollContent}
          showsVerticalScrollIndicator={false}
          overScrollMode="never"
        >
          <SettingsGroupCard style={styles.summaryCard}>
            <View style={styles.statusHeaderRow}>
              <View style={styles.statusLeft}>
                <View
                  style={[
                    styles.statusPill,
                    { backgroundColor: palette.bg, borderColor: palette.border }
                  ]}
                >
                  <Text
                    style={[
                      styles.statusPillText,
                      { fontSize: rf(12), color: palette.color }
                    ]}
                  >
                    {palette.label}
                  </Text>
                </View>
                <View
                  style={[
                    styles.categoryPill,
                    {
                      backgroundColor: isDark ? '#1E293B' : '#EFF6FF',
                      borderColor: isDark ? '#334155' : '#DBEAFE'
                    }
                  ]}
                >
                  <Text
                    style={[
                      styles.categoryText,
                      { fontSize: rf(12), color: isDark ? '#93C5FD' : SETTINGS_BLUE }
                    ]}
                  >
                    {CATEGORIES.find((c) => c.value === skill.category)?.label ??
                      skill.category}
                  </Text>
                </View>
              </View>

              <Switch
                value={skill.isEnabled}
                disabled={updateMutation.isPending}
                onValueChange={(nextVal) => {
                  lightTap();
                  updateMutation.mutate({ isEnabled: nextVal });
                }}
                trackColor={{ false: colors.border, true: '#93C5FD' }}
                thumbColor={skill.isEnabled ? SETTINGS_BLUE : '#FFFFFF'}
                accessibilityLabel="Toggle skill status"
              />
            </View>

            {skill.customPrompt ? (
              <Text
                style={[
                  styles.aiRuleText,
                  { fontSize: rf(14), color: colors.textSecondary }
                ]}
              >
                {skill.customPrompt}
              </Text>
            ) : null}
          </SettingsGroupCard>

          {table && table.rows.length > 0 ? (
            <View style={styles.sectionBlock}>
              <SettingsSectionLabel
                label={`Extracted Price List / Table (${table.rows.length})`}
              />
              <SettingsGroupCard style={styles.tableCard}>
                {multiColumnTable ? (
                  <ScrollView
                    horizontal
                    showsHorizontalScrollIndicator={false}
                    overScrollMode="never"
                  >
                    {renderTableRows(table.headers, table.rows)}
                  </ScrollView>
                ) : (
                  renderTableRows(table.headers, table.rows)
                )}
              </SettingsGroupCard>
            </View>
          ) : null}

          {notes.length > 0 ? (
            <View style={styles.sectionBlock}>
              <SettingsSectionLabel label="Extracted Details & Rules" />
              <SettingsGroupCard style={styles.notesCard}>
                {notes.map((line, idx) => (
                  <View
                    key={`note-${idx}`}
                    style={[
                      styles.noteRow,
                      idx < notes.length - 1 && {
                        borderBottomWidth: StyleSheet.hairlineWidth,
                        borderBottomColor: colors.border
                      }
                    ]}
                  >
                    <View style={styles.noteBullet} />
                    <Text
                      style={[
                        styles.noteText,
                        { fontSize: rf(13.5), color: colors.textPrimary }
                      ]}
                    >
                      {line}
                    </Text>
                  </View>
                ))}
              </SettingsGroupCard>
            </View>
          ) : null}

          {sourceDoc ? (
            <View style={styles.sectionBlock}>
              <SettingsSectionLabel label="Source Document" />
              <SettingsGroupCard style={styles.docCard}>
                <View style={styles.docMetaRow}>
                  <FileText size={17} color={SETTINGS_BLUE} />
                  <View style={styles.flexOne}>
                    <Text
                      style={[
                        styles.docTitle,
                        { fontSize: rf(14.5), color: colors.textPrimary }
                      ]}
                    >
                      {sourceDoc.fileName || sourceDoc.title}
                    </Text>
                    <Text style={[styles.docDate, { fontSize: rf(12) }]}>
                      Uploaded {formatShortDate(sourceDoc.createdAt)} ·{' '}
                      {sourceDoc.status}
                    </Text>
                  </View>
                </View>

                <View
                  style={[
                    styles.rawDocBox,
                    {
                      backgroundColor: colors.canvas,
                      borderColor: colors.border
                    }
                  ]}
                >
                  <Text
                    style={[
                      styles.rawDocText,
                      { fontSize: rf(13), color: colors.textSecondary }
                    ]}
                  >
                    {sourceDoc.rawContent}
                  </Text>
                </View>
              </SettingsGroupCard>
            </View>
          ) : null}

          {!skill.isCore ? (
            <TouchableOpacity
              activeOpacity={0.78}
              disabled={deleteMutation.isPending}
              onPress={() => {
                lightTap();
                deleteMutation.mutate();
              }}
              style={[
                styles.deleteSkillBtn,
                {
                  backgroundColor: isDark ? '#2D1215' : '#FEF2F2',
                  borderColor: isDark ? '#7F1D1D' : '#FECACA'
                }
              ]}
              accessibilityRole="button"
            >
              <Trash2
                size={17}
                color={isDark ? '#F87171' : '#DC2626'}
              />
              <Text
                style={[
                  styles.deleteSkillText,
                  {
                    fontSize: rf(14.5),
                    color: isDark ? '#F87171' : '#DC2626'
                  }
                ]}
              >
                Delete Skill
              </Text>
            </TouchableOpacity>
          ) : null}
        </ScrollView>
      )}

      <ModalSheet
        visible={editOpen}
        title="Edit Skill"
        onClose={() => {
          if (!updateMutation.isPending) {
            setEditOpen(false);
          }
        }}
        footer={
          <Button
            label="Save Changes"
            variant="primary"
            size="lg"
            fullWidth
            loading={updateMutation.isPending}
            onPress={() => {
              if (editTitle.trim().length < 2) {
                setFormError('Enter a skill name (min 2 characters).');
                return;
              }
              if (editPrompt.trim().length < 5) {
                setFormError('Describe how the AI should work.');
                return;
              }
              setFormError(null);
              updateMutation.mutate({
                title: editTitle.trim(),
                category: editCategory,
                customPrompt: editPrompt.trim()
              });
            }}
          />
        }
      >
        <View style={styles.modalBody}>
          <Input
            label="Skill Name"
            value={editTitle}
            onChangeText={setEditTitle}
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
                const active = editCategory === opt.value;
                return (
                  <TouchableOpacity
                    key={opt.value}
                    activeOpacity={0.8}
                    onPress={() => {
                      lightTap();
                      setEditCategory(opt.value);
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
            value={editPrompt}
            onChangeText={setEditPrompt}
            multiline
            numberOfLines={5}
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
  headerRight: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8
  },
  headerIconBtn: {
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
  errorWrap: {
    padding: 16
  },
  errorCard: {
    padding: 20,
    alignItems: 'center',
    gap: 10
  },
  errorTitle: {
    fontFamily: FONT_FAMILY.bold
  },
  summaryCard: {
    padding: 14,
    gap: 12
  },
  statusHeaderRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 10
  },
  statusLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    flexWrap: 'wrap'
  },
  statusPill: {
    borderRadius: 999,
    borderWidth: 1,
    paddingHorizontal: 10,
    paddingVertical: 4
  },
  statusPillText: {
    fontFamily: FONT_FAMILY.semibold
  },
  categoryPill: {
    borderRadius: 999,
    borderWidth: 1,
    paddingHorizontal: 10,
    paddingVertical: 4
  },
  categoryText: {
    fontFamily: FONT_FAMILY.semibold
  },
  aiRuleText: {
    fontFamily: FONT_FAMILY.regular,
    lineHeight: 21
  },
  sectionBlock: {
    gap: 8
  },
  tableCard: {
    overflow: 'hidden'
  },
  tableHeaderRow: {
    flexDirection: 'row',
    borderBottomWidth: 1
  },
  tableBodyRow: {
    flexDirection: 'row'
  },
  tableCellMain: {
    flex: 1.5,
    paddingHorizontal: 12,
    paddingVertical: 11,
    justifyContent: 'center'
  },
  tableCellRight: {
    flex: 1,
    paddingHorizontal: 12,
    paddingVertical: 11,
    justifyContent: 'center'
  },
  tableCellWide: {
    width: 140,
    paddingHorizontal: 12,
    paddingVertical: 11,
    justifyContent: 'center'
  },
  tableHeaderText: {
    fontFamily: FONT_FAMILY.bold
  },
  tableCellText: {
    fontFamily: FONT_FAMILY.regular
  },
  tablePriceText: {
    fontFamily: FONT_FAMILY.semibold,
    fontVariant: ['tabular-nums']
  },
  notesCard: {
    overflow: 'hidden'
  },
  noteRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 10,
    paddingHorizontal: 14,
    paddingVertical: 11
  },
  noteBullet: {
    width: 6,
    height: 6,
    borderRadius: 3,
    backgroundColor: SETTINGS_BLUE,
    marginTop: 7,
    flexShrink: 0
  },
  noteText: {
    flex: 1,
    fontFamily: FONT_FAMILY.regular,
    lineHeight: 20
  },
  docCard: {
    padding: 14,
    gap: 12
  },
  docMetaRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10
  },
  docTitle: {
    fontFamily: FONT_FAMILY.semibold
  },
  docDate: {
    marginTop: 2,
    fontFamily: FONT_FAMILY.regular,
    color: '#64748B'
  },
  rawDocBox: {
    borderRadius: 12,
    borderWidth: 1,
    padding: 12
  },
  rawDocText: {
    fontFamily: FONT_FAMILY.regular,
    lineHeight: 20
  },
  deleteSkillBtn: {
    minHeight: 48,
    borderRadius: 14,
    borderWidth: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8
  },
  deleteSkillText: {
    fontFamily: FONT_FAMILY.semibold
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
