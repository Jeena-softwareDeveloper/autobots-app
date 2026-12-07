import type { NativeStackScreenProps } from '@react-navigation/native-stack';
import {
  useInfiniteQuery,
  useMutation,
  useQueryClient
} from '@tanstack/react-query';
import * as DocumentPicker from 'expo-document-picker';
import * as ImagePicker from 'expo-image-picker';
import {
  BookOpen,
  Camera,
  ChevronRight,
  FileUp,
  Image as ImageIcon,
  Plus,
  Sparkles,
  Type,
  X
} from 'lucide-react-native';
import React, { useMemo, useState } from 'react';
import {
  FlatList,
  Image,
  StyleSheet,
  Text,
  TouchableOpacity,
  View
} from 'react-native';
import { AppHeader } from '../../components/layout/AppHeader';
import { ScreenWrapper } from '../../components/layout/ScreenWrapper';
import { KnowledgeDocCard } from '../../components/settings/KnowledgeDocCard';
import {
  SETTINGS_BLUE,
  SettingsGroupCard,
  SettingsSectionLabel
} from '../../components/settings/SettingsPrimitives';
import { Badge } from '../../components/ui/Badge';
import { Button } from '../../components/ui/Button';
import { EmptyState } from '../../components/ui/EmptyState';
import { Input } from '../../components/ui/Input';
import { ModalSheet } from '../../components/ui/ModalSheet';
import { StatusPill } from '../../components/ui/StatusPill';
import { errorPulse, lightTap, successPulse } from '../../native/haptics';
import type { AppStackParamList } from '../../navigation/navigationTypes';
import { knowledgeService } from '../../services/knowledgeService';
import { useTenantStore } from '../../store/tenantStore';
import { useToastStore } from '../../store/toastStore';
import { useResponsiveScale } from '../../theme/responsive';
import { FONT_FAMILY } from '../../theme/typography';
import { useAppTheme } from '../../theme/useAppTheme';
import type {
  CreateKnowledgeDocumentPayload,
  KnowledgeDocType,
  KnowledgeDocument
} from '../../types/tenant.types';
import { formatShortDate } from '../../utils/date';
import { createKnowledgeDocumentSchema } from '../../validations/tenant.validation';

type Props = NativeStackScreenProps<AppStackParamList, 'KnowledgeBase'>;

const DOC_TYPES: Array<{ value: KnowledgeDocType; label: string }> = [
  { value: 'PRICE_LIST', label: 'Price List' },
  { value: 'CATALOG', label: 'Catalog' },
  { value: 'FAQ', label: 'FAQ' },
  { value: 'POLICY', label: 'Policy' }
];

type InputMode = 'file' | 'text';

interface PickedAsset {
  uri: string;
  name: string;
  mimeType: string;
  isImage: boolean;
}

export function KnowledgeBaseScreen({ navigation }: Props): React.JSX.Element {
  const queryClient = useQueryClient();
  const activeTenantId = useTenantStore((s) => s.activeTenantId);
  const showToast = useToastStore((s) => s.showToast);
  const { colors, isDark } = useAppTheme();
  const { rf } = useResponsiveScale();

  const [addOpen, setAddOpen] = useState(false);
  const [inputMode, setInputMode] = useState<InputMode>('file');
  const [pickedFile, setPickedFile] = useState<PickedAsset | null>(null);
  const [selectedDoc, setSelectedDoc] = useState<KnowledgeDocument | null>(null);
  const [title, setTitle] = useState('');
  const [docType, setDocType] = useState<KnowledgeDocType>('PRICE_LIST');
  const [rawContent, setRawContent] = useState('');
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [deletingDocId, setDeletingDocId] = useState<string | null>(null);
  const [lastExtractedCount, setLastExtractedCount] = useState<number>(0);

  const docsQuery = useInfiniteQuery({
    queryKey: ['knowledge-docs', activeTenantId],
    queryFn: ({ pageParam }) => knowledgeService.listDocuments(pageParam),
    initialPageParam: undefined as string | undefined,
    getNextPageParam: (lastPage) => lastPage.nextCursor ?? undefined,
    enabled: Boolean(activeTenantId)
  });

  const documents = useMemo(
    () => docsQuery.data?.pages.flatMap((p) => p.items) ?? [],
    [docsQuery.data]
  );

  const resetForm = (): void => {
    setPickedFile(null);
    setTitle('');
    setRawContent('');
    setErrors({});
    setInputMode('file');
  };

  const invalidateKnowledgeAndSkills = async (): Promise<void> => {
    await Promise.all([
      queryClient.invalidateQueries({ queryKey: ['knowledge-docs', activeTenantId] }),
      queryClient.invalidateQueries({ queryKey: ['knowledge-documents', activeTenantId] }),
      queryClient.invalidateQueries({ queryKey: ['tenant-skills', activeTenantId] })
    ]);
  };

  const uploadTextMutation = useMutation({
    mutationFn: (payload: CreateKnowledgeDocumentPayload) =>
      knowledgeService.uploadDocument(payload),
    onSuccess: (res) => {
      successPulse();
      const count = res.extractedSkills?.length ?? 0;
      setLastExtractedCount(count);
      setAddOpen(false);
      resetForm();
      void invalidateKnowledgeAndSkills();
      showToast({
        type: 'success',
        message:
          count > 0
            ? `Saved & AI created ${count} Skill${count > 1 ? 's' : ''} for your business`
            : 'Price list saved for AI assistant'
      });
    },
    onError: (error: Error) => {
      errorPulse();
      showToast({ type: 'error', message: error.message });
    }
  });

  const uploadFileMutation = useMutation({
    mutationFn: (asset: PickedAsset) =>
      knowledgeService.uploadFile({
        fileUri: asset.uri,
        fileName: asset.name,
        mimeType: asset.mimeType,
        title: title.trim() || undefined,
        docType
      }),
    onSuccess: (res) => {
      successPulse();
      const count = res.extractedSkills?.length ?? 0;
      setLastExtractedCount(count);
      setAddOpen(false);
      resetForm();
      void invalidateKnowledgeAndSkills();
      showToast({
        type: 'success',
        message:
          count > 0
            ? `AI read file & stored ${count} Skill${count > 1 ? 's' : ''}`
            : 'File uploaded & read by AI'
      });
    },
    onError: (error: Error) => {
      errorPulse();
      showToast({ type: 'error', message: error.message });
    }
  });

  const deleteMutation = useMutation({
    mutationFn: (docId: string) => knowledgeService.deleteDocument(docId),
    onSuccess: () => {
      successPulse();
      setDeletingDocId(null);
      setSelectedDoc(null);
      void invalidateKnowledgeAndSkills();
      showToast({ type: 'info', message: 'Document removed' });
    },
    onError: (error: Error) => {
      errorPulse();
      setDeletingDocId(null);
      showToast({ type: 'error', message: error.message });
    }
  });

  const handlePickCamera = async (): Promise<void> => {
    lightTap();
    const perm = await ImagePicker.requestCameraPermissionsAsync();
    if (!perm.granted) {
      showToast({
        type: 'warning',
        message: 'Allow Camera permission to scan price list photos'
      });
      return;
    }
    const res = await ImagePicker.launchCameraAsync({
      mediaTypes: ['images'],
      quality: 0.85
    });
    if (res.canceled || !res.assets[0]) {
      return;
    }
    const asset = res.assets[0];
    const name = asset.fileName ?? `price_photo_${Date.now()}.jpg`;
    setPickedFile({
      uri: asset.uri,
      name,
      mimeType: asset.mimeType ?? 'image/jpeg',
      isImage: true
    });
    if (!title.trim()) {
      setTitle(name.replace(/\.[^.]+$/, ''));
    }
    setErrors({});
  };

  const handlePickGallery = async (): Promise<void> => {
    lightTap();
    const perm = await ImagePicker.requestMediaLibraryPermissionsAsync();
    if (!perm.granted) {
      showToast({
        type: 'warning',
        message: 'Allow Photos permission to select catalog images'
      });
      return;
    }
    const res = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ['images'],
      quality: 0.85
    });
    if (res.canceled || !res.assets[0]) {
      return;
    }
    const asset = res.assets[0];
    const name = asset.fileName ?? `catalog_image_${Date.now()}.jpg`;
    setPickedFile({
      uri: asset.uri,
      name,
      mimeType: asset.mimeType ?? 'image/jpeg',
      isImage: true
    });
    if (!title.trim()) {
      setTitle(name.replace(/\.[^.]+$/, ''));
    }
    setErrors({});
  };

  const handlePickDocument = async (): Promise<void> => {
    lightTap();
    const res = await DocumentPicker.getDocumentAsync({
      type: '*/*',
      copyToCacheDirectory: true
    });
    if (res.canceled || !res.assets[0]) {
      return;
    }
    const asset = res.assets[0];
    const mime = asset.mimeType ?? 'application/octet-stream';
    const isImage = mime.startsWith('image/');
    setPickedFile({
      uri: asset.uri,
      name: asset.name,
      mimeType: mime,
      isImage
    });
    if (!title.trim()) {
      setTitle(asset.name.replace(/\.[^.]+$/, ''));
    }
    setErrors({});
  };

  const handleSave = (): void => {
    if (inputMode === 'file') {
      if (!pickedFile) {
        setErrors({ file: 'Choose a photo or document to upload' });
        return;
      }
      setErrors({});
      uploadFileMutation.mutate(pickedFile);
      return;
    }

    const parsed = createKnowledgeDocumentSchema.safeParse({
      title,
      docType,
      rawContent
    });

    if (!parsed.success) {
      const nextErrors: Record<string, string> = {};
      for (const issue of parsed.error.issues) {
        nextErrors[String(issue.path[0] ?? 'form')] = issue.message;
      }
      setErrors(nextErrors);
      return;
    }

    setErrors({});
    uploadTextMutation.mutate(parsed.data);
  };

  const saving = uploadTextMutation.isPending || uploadFileMutation.isPending;

  return (
    <ScreenWrapper
      edges={['top', 'bottom']}
      noPadding
      header={
        <AppHeader
          variant="contextual"
          title="Price List & Info"
          onBack={() => navigation.goBack()}
          rightAction={
            <TouchableOpacity
              activeOpacity={0.74}
              onPress={() => {
                lightTap();
                setAddOpen(true);
              }}
              style={[
                styles.addHeaderBtn,
                { backgroundColor: isDark ? '#1E293B' : '#EFF6FF' }
              ]}
              accessibilityRole="button"
              accessibilityLabel="Upload document or photo"
            >
              <Plus
                size={20}
                strokeWidth={2.2}
                color={isDark ? '#93C5FD' : SETTINGS_BLUE}
              />
            </TouchableOpacity>
          }
        />
      }
    >
      <View style={styles.topSkillsStripWrap}>
        <TouchableOpacity
          activeOpacity={0.8}
          onPress={() => {
            lightTap();
            navigation.navigate('TenantSkills');
          }}
          style={[
            styles.skillsShortcutCard,
            {
              backgroundColor: isDark ? '#172554' : '#EFF6FF',
              borderColor: isDark ? '#1E40AF' : '#BFDBFE'
            }
          ]}
          accessibilityRole="button"
          accessibilityLabel="Open AI Skills menu"
        >
          <View style={styles.skillsShortcutLeft}>
            <View
              style={[
                styles.skillsIconBadge,
                { backgroundColor: isDark ? '#1E3A8A' : '#DBEAFE' }
              ]}
            >
              <Sparkles
                size={18}
                strokeWidth={2.1}
                color={isDark ? '#93C5FD' : '#0052CC'}
              />
            </View>
            <View style={styles.flexOne}>
              <Text
                style={[
                  styles.skillsShortcutTitle,
                  { fontSize: rf(14.5), color: colors.textPrimary }
                ]}
              >
                {lastExtractedCount > 0
                  ? `AI created ${lastExtractedCount} Skills — View Skills`
                  : 'View Saved AI Skills'}
              </Text>
              <Text
                style={[
                  styles.skillsShortcutSub,
                  { fontSize: rf(12), color: colors.textSecondary }
                ]}
              >
                Any photo, PDF, Excel, Word or text uploaded here is read by AI and stored in Skills
              </Text>
            </View>
          </View>
          <ChevronRight size={18} color={isDark ? '#93C5FD' : '#0052CC'} />
        </TouchableOpacity>
      </View>

      {docsQuery.isLoading ? (
        <View style={styles.listPad}>
          <SettingsSectionLabel label="Uploaded Files & Lists" />
          {[0, 1].map((idx) => (
            <SettingsGroupCard key={idx} style={styles.skeletonCard}>
              <View style={styles.skeletonRow}>
                <View
                  style={[
                    styles.skeletonIcon,
                    { backgroundColor: isDark ? '#27272A' : '#E2E8F0' }
                  ]}
                />
                <View style={styles.skeletonText}>
                  <View
                    style={[
                      styles.skeletonTitle,
                      { backgroundColor: isDark ? '#27272A' : '#E2E8F0' }
                    ]}
                  />
                  <View
                    style={[
                      styles.skeletonSub,
                      { backgroundColor: isDark ? '#18181B' : '#F1F5F9' }
                    ]}
                  />
                </View>
              </View>
            </SettingsGroupCard>
          ))}
        </View>
      ) : docsQuery.isError ? (
        <View style={styles.listPad}>
          <SettingsGroupCard style={styles.errorCard}>
            <Text
              style={[
                styles.errorTitle,
                { fontSize: rf(15), color: colors.textPrimary }
              ]}
            >
              Unable to load uploads
            </Text>
            <Text style={[styles.errorSub, { fontSize: rf(13) }]}>
              Check your connection and try again.
            </Text>
            <Button
              label="Try Again"
              onPress={() => void docsQuery.refetch()}
              style={styles.retryBtn}
            />
          </SettingsGroupCard>
        </View>
      ) : (
        <FlatList
          data={documents}
          keyExtractor={(item) => item.id}
          contentContainerStyle={styles.listPad}
          overScrollMode="never"
          showsVerticalScrollIndicator={false}
          onEndReached={() => {
            if (docsQuery.hasNextPage && !docsQuery.isFetchingNextPage) {
              void docsQuery.fetchNextPage();
            }
          }}
          onEndReachedThreshold={0.4}
          ListHeaderComponent={
            documents.length > 0 ? (
              <SettingsSectionLabel label="Uploaded Files & Lists" />
            ) : undefined
          }
          renderItem={({ item }) => (
            <KnowledgeDocCard
              document={item}
              deleting={deleteMutation.isPending && deletingDocId === item.id}
              onPress={() => setSelectedDoc(item)}
              onDelete={() => {
                setDeletingDocId(item.id);
                deleteMutation.mutate(item.id);
              }}
            />
          )}
          ListEmptyComponent={
            <EmptyState
              card
              icon={<BookOpen size={26} color={SETTINGS_BLUE} />}
              title="No price lists or photos yet"
              description="Upload photos of rate cards, PDFs, Excel sheets, Word docs, or type details. AI will read them and store clean Skills for your business."
              actionLabel="Upload Photo or Document"
              onAction={() => setAddOpen(true)}
            />
          }
        />
      )}

      <ModalSheet
        visible={addOpen}
        title="Upload Price List, Photo or Info"
        onClose={() => {
          if (!saving) {
            setAddOpen(false);
          }
        }}
        footer={
          <Button
            label={
              saving
                ? 'AI Reading & Saving Skills...'
                : inputMode === 'file'
                  ? 'Upload & Read with AI'
                  : 'Save & Create AI Skills'
            }
            variant="primary"
            size="lg"
            fullWidth
            loading={saving}
            onPress={handleSave}
          />
        }
      >
        <View style={styles.modalForm}>
          <View
            style={[
              styles.modeTabsTrack,
              {
                backgroundColor: isDark ? '#18181B' : '#F1F5F9',
                borderColor: colors.border
              }
            ]}
          >
            <TouchableOpacity
              activeOpacity={0.8}
              onPress={() => {
                lightTap();
                setInputMode('file');
                setErrors({});
              }}
              style={[
                styles.modeTabBtn,
                inputMode === 'file' && styles.modeTabBtnActive
              ]}
              accessibilityRole="tab"
              accessibilityState={{ selected: inputMode === 'file' }}
            >
              <FileUp
                size={15}
                color={inputMode === 'file' ? '#FFFFFF' : colors.textSecondary}
              />
              <Text
                style={[
                  styles.modeTabText,
                  {
                    fontSize: rf(13),
                    color: inputMode === 'file' ? '#FFFFFF' : colors.textSecondary
                  }
                ]}
              >
                Photo / File
              </Text>
            </TouchableOpacity>

            <TouchableOpacity
              activeOpacity={0.8}
              onPress={() => {
                lightTap();
                setInputMode('text');
                setErrors({});
              }}
              style={[
                styles.modeTabBtn,
                inputMode === 'text' && styles.modeTabBtnActive
              ]}
              accessibilityRole="tab"
              accessibilityState={{ selected: inputMode === 'text' }}
            >
              <Type
                size={15}
                color={inputMode === 'text' ? '#FFFFFF' : colors.textSecondary}
              />
              <Text
                style={[
                  styles.modeTabText,
                  {
                    fontSize: rf(13),
                    color: inputMode === 'text' ? '#FFFFFF' : colors.textSecondary
                  }
                ]}
              >
                Type / Paste
              </Text>
            </TouchableOpacity>
          </View>

          {inputMode === 'file' ? (
            <View style={styles.pickerSection}>
              <View style={styles.pickerGrid}>
                <TouchableOpacity
                  activeOpacity={0.8}
                  disabled={saving}
                  onPress={() => void handlePickCamera()}
                  style={[
                    styles.pickerActionTile,
                    {
                      backgroundColor: colors.canvas,
                      borderColor: colors.border
                    }
                  ]}
                  accessibilityRole="button"
                >
                  <Camera size={20} color="#0052CC" />
                  <Text
                    style={[
                      styles.pickerTileLabel,
                      { fontSize: rf(12.5), color: colors.textPrimary }
                    ]}
                  >
                    Take Photo
                  </Text>
                </TouchableOpacity>

                <TouchableOpacity
                  activeOpacity={0.8}
                  disabled={saving}
                  onPress={() => void handlePickGallery()}
                  style={[
                    styles.pickerActionTile,
                    {
                      backgroundColor: colors.canvas,
                      borderColor: colors.border
                    }
                  ]}
                  accessibilityRole="button"
                >
                  <ImageIcon size={20} color="#7C3AED" />
                  <Text
                    style={[
                      styles.pickerTileLabel,
                      { fontSize: rf(12.5), color: colors.textPrimary }
                    ]}
                  >
                    Photo Gallery
                  </Text>
                </TouchableOpacity>

                <TouchableOpacity
                  activeOpacity={0.8}
                  disabled={saving}
                  onPress={() => void handlePickDocument()}
                  style={[
                    styles.pickerActionTile,
                    {
                      backgroundColor: colors.canvas,
                      borderColor: colors.border
                    }
                  ]}
                  accessibilityRole="button"
                >
                  <FileUp size={20} color="#16A34A" />
                  <Text
                    style={[
                      styles.pickerTileLabel,
                      { fontSize: rf(12.5), color: colors.textPrimary }
                    ]}
                  >
                    PDF / Excel / Doc
                  </Text>
                </TouchableOpacity>
              </View>

              {pickedFile ? (
                <View
                  style={[
                    styles.selectedFileCard,
                    {
                      backgroundColor: colors.canvas,
                      borderColor: '#0052CC'
                    }
                  ]}
                >
                  {pickedFile.isImage ? (
                    <Image
                      source={{ uri: pickedFile.uri }}
                      style={styles.previewThumb}
                    />
                  ) : (
                    <View
                      style={[
                        styles.fileIconBox,
                        { backgroundColor: isDark ? '#1E293B' : '#EFF6FF' }
                      ]}
                    >
                      <FileUp size={20} color="#0052CC" />
                    </View>
                  )}
                  <View style={styles.flexOne}>
                    <Text
                      numberOfLines={2}
                      style={[
                        styles.selectedFileName,
                        { fontSize: rf(13.5), color: colors.textPrimary }
                      ]}
                    >
                      {pickedFile.name}
                    </Text>
                    <Text
                      numberOfLines={1}
                      style={[styles.selectedFileMime, { fontSize: rf(11.5) }]}
                    >
                      Ready for AI reading &amp; skill creation
                    </Text>
                  </View>
                  <TouchableOpacity
                    activeOpacity={0.75}
                    onPress={() => setPickedFile(null)}
                    style={styles.removePickedBtn}
                    accessibilityRole="button"
                    accessibilityLabel="Remove selected file"
                  >
                    <X size={16} color={colors.textSecondary} />
                  </TouchableOpacity>
                </View>
              ) : null}

              {errors['file'] ? (
                <Text style={[styles.fileErrorText, { fontSize: rf(12.5) }]}>
                  {errors['file']}
                </Text>
              ) : null}
            </View>
          ) : null}

          <Input
            label={inputMode === 'file' ? 'Title (Optional)' : 'Title'}
            value={title}
            onChangeText={setTitle}
            placeholder="e.g. 2026 Product & Service Rates"
            error={errors['title']}
          />

          <View style={styles.typeField}>
            <Text
              style={[
                styles.typeLabel,
                { fontSize: rf(13), color: colors.textPrimary }
              ]}
            >
              Category
            </Text>
            <View style={styles.typePillsRow}>
              {DOC_TYPES.map((opt) => {
                const active = docType === opt.value;
                return (
                  <TouchableOpacity
                    key={opt.value}
                    activeOpacity={0.8}
                    onPress={() => {
                      lightTap();
                      setDocType(opt.value);
                    }}
                    style={[
                      styles.typePill,
                      {
                        backgroundColor: active
                          ? SETTINGS_BLUE
                          : isDark
                            ? '#18181B'
                            : '#F1F5F9',
                        borderColor: active
                          ? SETTINGS_BLUE
                          : isDark
                            ? '#27272A'
                            : '#E2E8F0'
                      }
                    ]}
                    accessibilityRole="button"
                    accessibilityState={{ selected: active }}
                  >
                    <Text
                      style={[
                        styles.typePillText,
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

          {inputMode === 'text' ? (
            <Input
              label="Items, Rates & AI Rules"
              value={rawContent}
              onChangeText={setRawContent}
              multiline
              numberOfLines={6}
              placeholder="Paste item names, prices, GST %, discounts, rules, or FAQs..."
              error={errors['rawContent']}
            />
          ) : null}
        </View>
      </ModalSheet>

      <ModalSheet
        visible={selectedDoc !== null}
        title={selectedDoc?.title ?? 'Document Details'}
        onClose={() => setSelectedDoc(null)}
        footer={
          selectedDoc ? (
            <Button
              label="Delete Document"
              variant="danger"
              fullWidth
              loading={
                deleteMutation.isPending && deletingDocId === selectedDoc.id
              }
              onPress={() => {
                setDeletingDocId(selectedDoc.id);
                deleteMutation.mutate(selectedDoc.id);
              }}
            />
          ) : undefined
        }
      >
        {selectedDoc ? (
          <View style={styles.previewWrap}>
            <View style={styles.previewBadges}>
              <Badge
                label={
                  DOC_TYPES.find((t) => t.value === selectedDoc.docType)?.label ??
                  selectedDoc.docType
                }
                tone="neutral"
              />
              <StatusPill status={selectedDoc.status} />
            </View>
            <SettingsGroupCard>
              <View style={styles.detailRow}>
                <Text style={[styles.detailLabel, { fontSize: rf(13) }]}>
                  Added By
                </Text>
                <Text
                  style={[
                    styles.detailValue,
                    { fontSize: rf(13.5), color: colors.textPrimary }
                  ]}
                >
                  {selectedDoc.uploadedBy.fullName || 'Business Owner'}
                </Text>
              </View>
              <View
                style={[
                  styles.detailDivider,
                  { backgroundColor: isDark ? '#1F2937' : '#F1F5F9' }
                ]}
              />
              <View style={styles.detailRow}>
                <Text style={[styles.detailLabel, { fontSize: rf(13) }]}>
                  Uploaded
                </Text>
                <Text
                  style={[
                    styles.detailValue,
                    { fontSize: rf(13.5), color: colors.textPrimary }
                  ]}
                >
                  {formatShortDate(selectedDoc.createdAt)}
                </Text>
              </View>
              <View
                style={[
                  styles.detailDivider,
                  { backgroundColor: isDark ? '#1F2937' : '#F1F5F9' }
                ]}
              />
              <View style={styles.detailRow}>
                <Text style={[styles.detailLabel, { fontSize: rf(13) }]}>
                  Assistant Status
                </Text>
                <Text
                  style={[
                    styles.detailValue,
                    { fontSize: rf(13.5), color: colors.textPrimary }
                  ]}
                >
                  {selectedDoc.status === 'READY'
                    ? 'Active for customer quotes & Skills'
                    : selectedDoc.status === 'PROCESSING'
                      ? 'Preparing for quotes'
                      : 'Needs re-upload'}
                </Text>
              </View>
            </SettingsGroupCard>
          </View>
        ) : null}
      </ModalSheet>
    </ScreenWrapper>
  );
}

const styles = StyleSheet.create({
  flexOne: {
    flex: 1
  },
  addHeaderBtn: {
    width: 44,
    height: 44,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center'
  },
  topSkillsStripWrap: {
    paddingHorizontal: 16,
    paddingTop: 12
  },
  skillsShortcutCard: {
    borderRadius: 14,
    borderWidth: 1,
    paddingHorizontal: 12,
    paddingVertical: 11,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 10
  },
  skillsShortcutLeft: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10
  },
  skillsIconBadge: {
    width: 36,
    height: 36,
    borderRadius: 10,
    alignItems: 'center',
    justifyContent: 'center',
    flexShrink: 0
  },
  skillsShortcutTitle: {
    fontFamily: FONT_FAMILY.semibold
  },
  skillsShortcutSub: {
    marginTop: 2,
    fontFamily: FONT_FAMILY.regular
  },
  listPad: {
    flexGrow: 1,
    paddingHorizontal: 16,
    paddingVertical: 16
  },
  skeletonCard: {
    padding: 14,
    marginBottom: 12
  },
  skeletonRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12
  },
  skeletonIcon: {
    width: 38,
    height: 38,
    borderRadius: 10
  },
  skeletonText: {
    flex: 1,
    gap: 6
  },
  skeletonTitle: {
    width: '55%',
    height: 14,
    borderRadius: 7
  },
  skeletonSub: {
    width: '38%',
    height: 11,
    borderRadius: 6
  },
  errorCard: {
    padding: 20,
    alignItems: 'center',
    gap: 8
  },
  errorTitle: {
    fontFamily: FONT_FAMILY.bold,
    textAlign: 'center'
  },
  errorSub: {
    fontFamily: FONT_FAMILY.regular,
    color: '#64748B',
    textAlign: 'center'
  },
  retryBtn: {
    marginTop: 6
  },
  modalForm: {
    gap: 14
  },
  modeTabsTrack: {
    flexDirection: 'row',
    borderRadius: 12,
    borderWidth: 1,
    padding: 3,
    gap: 4
  },
  modeTabBtn: {
    flex: 1,
    minHeight: 44,
    borderRadius: 9,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6
  },
  modeTabBtnActive: {
    backgroundColor: SETTINGS_BLUE
  },
  modeTabText: {
    fontFamily: FONT_FAMILY.semibold
  },
  pickerSection: {
    gap: 10
  },
  pickerGrid: {
    flexDirection: 'row',
    gap: 8
  },
  pickerActionTile: {
    flex: 1,
    minHeight: 68,
    borderRadius: 14,
    borderWidth: 1,
    paddingHorizontal: 6,
    paddingVertical: 10,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6
  },
  pickerTileLabel: {
    fontFamily: FONT_FAMILY.semibold,
    textAlign: 'center'
  },
  selectedFileCard: {
    borderRadius: 14,
    borderWidth: 1.2,
    padding: 10,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10
  },
  previewThumb: {
    width: 44,
    height: 44,
    borderRadius: 8
  },
  fileIconBox: {
    width: 44,
    height: 44,
    borderRadius: 10,
    alignItems: 'center',
    justifyContent: 'center'
  },
  selectedFileName: {
    fontFamily: FONT_FAMILY.semibold
  },
  selectedFileMime: {
    marginTop: 2,
    fontFamily: FONT_FAMILY.regular,
    color: '#16A34A'
  },
  removePickedBtn: {
    width: 40,
    height: 40,
    alignItems: 'center',
    justifyContent: 'center'
  },
  fileErrorText: {
    fontFamily: FONT_FAMILY.medium,
    color: '#DC2626'
  },
  typeField: {
    gap: 8
  },
  typeLabel: {
    fontFamily: FONT_FAMILY.semibold
  },
  typePillsRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8
  },
  typePill: {
    minHeight: 44,
    borderRadius: 999,
    borderWidth: 1,
    paddingHorizontal: 14,
    alignItems: 'center',
    justifyContent: 'center'
  },
  typePillText: {
    fontFamily: FONT_FAMILY.semibold
  },
  previewWrap: {
    gap: 14
  },
  previewBadges: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8
  },
  detailRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 14,
    paddingVertical: 12,
    gap: 12
  },
  detailDivider: {
    height: 1,
    width: '100%'
  },
  detailLabel: {
    fontFamily: FONT_FAMILY.regular,
    color: '#64748B'
  },
  detailValue: {
    fontFamily: FONT_FAMILY.semibold
  }
});
