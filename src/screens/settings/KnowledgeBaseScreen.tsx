import type { NativeStackScreenProps } from '@react-navigation/native-stack';
import {
  useInfiniteQuery,
  useMutation,
  useQueryClient
} from '@tanstack/react-query';
import { BookOpen, Plus } from 'lucide-react-native';
import React, { useMemo, useState } from 'react';
import { FlatList, RefreshControl, Text, TouchableOpacity, View } from 'react-native';
import { AppHeader } from '../../components/layout/AppHeader';
import { ScreenWrapper } from '../../components/layout/ScreenWrapper';
import { KnowledgeDocCard } from '../../components/settings/KnowledgeDocCard';
import { Button } from '../../components/ui/Button';
import { EmptyState } from '../../components/ui/EmptyState';
import { Input } from '../../components/ui/Input';
import { Loader } from '../../components/ui/Loader';
import { ModalSheet } from '../../components/ui/ModalSheet';
import { COLORS } from '../../config/theme';
import { BOT_BRAND } from '../../config/brand';
import { errorPulse, lightTap, successPulse } from '../../native/haptics';
import type { AppStackParamList } from '../../navigation/navigationTypes';
import { knowledgeService } from '../../services/knowledgeService';
import { useTenantStore } from '../../store/tenantStore';
import { useToastStore } from '../../store/toastStore';
import type {
  CreateKnowledgeDocumentPayload,
  KnowledgeDocType
} from '../../types/tenant.types';
import { createKnowledgeDocumentSchema } from '../../validations/tenant.validation';

type Props = NativeStackScreenProps<AppStackParamList, 'KnowledgeBase'>;

const DOC_TYPES: Array<{ value: KnowledgeDocType; label: string }> = [
  { value: 'PRICE_LIST', label: 'Price List' },
  { value: 'CATALOG', label: 'Catalog' },
  { value: 'FAQ', label: 'FAQ' },
  { value: 'POLICY', label: 'Policy' }
];

export function KnowledgeBaseScreen({ navigation }: Props): React.JSX.Element {
  const queryClient = useQueryClient();
  const activeTenantId = useTenantStore((s) => s.activeTenantId);
  const showToast = useToastStore((s) => s.showToast);

  const [addOpen, setAddOpen] = useState(false);
  const [title, setTitle] = useState('');
  const [docType, setDocType] = useState<KnowledgeDocType>('PRICE_LIST');
  const [rawContent, setRawContent] = useState('');
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [deletingDocId, setDeletingDocId] = useState<string | null>(null);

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

  const uploadMutation = useMutation({
    mutationFn: (payload: CreateKnowledgeDocumentPayload) =>
      knowledgeService.uploadDocument(payload),
    onSuccess: () => {
      successPulse();
      setAddOpen(false);
      setTitle('');
      setRawContent('');
      setErrors({});
      void queryClient.invalidateQueries({
        queryKey: ['knowledge-docs', activeTenantId]
      });
      showToast({
        type: 'success',
        message: 'Document queued for AI vector indexing'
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
      void queryClient.invalidateQueries({
        queryKey: ['knowledge-docs', activeTenantId]
      });
      showToast({ type: 'info', message: 'Knowledge document removed' });
    },
    onError: (error: Error) => {
      errorPulse();
      setDeletingDocId(null);
      showToast({ type: 'error', message: error.message });
    }
  });

  const handleSave = (): void => {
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
    uploadMutation.mutate(parsed.data);
  };

  return (
    <ScreenWrapper
      edges={['top', 'bottom']}
      header={
        <AppHeader
          variant="contextual"
          title={`Teach ${BOT_BRAND.name} Prices`}
          subtitle={`Upload your price list & catalog so ${BOT_BRAND.name} quotes exact rates`}
          onBack={() => navigation.goBack()}
          rightAction={
            <TouchableOpacity
              onPress={() => setAddOpen(true)}
              className="min-h-[48px] min-w-[48px] items-center justify-center rounded-full"
              accessibilityRole="button"
              accessibilityLabel="Add knowledge document"
            >
              <Plus size={22} color={COLORS.primary} />
            </TouchableOpacity>
          }
        />
      }
    >
      {docsQuery.isLoading ? (
        <Loader label="Loading AI knowledge documents..." />
      ) : (
        <FlatList
          data={documents}
          keyExtractor={(item) => item.id}
          contentContainerClassName="px-4 pb-6 pt-3 flex-grow"
          refreshControl={
            <RefreshControl
              refreshing={docsQuery.isRefetching}
              onRefresh={() => void docsQuery.refetch()}
              tintColor={COLORS.primary}
            />
          }
          onEndReached={() => {
            if (docsQuery.hasNextPage && !docsQuery.isFetchingNextPage) {
              void docsQuery.fetchNextPage();
            }
          }}
          onEndReachedThreshold={0.4}
          renderItem={({ item }) => (
            <KnowledgeDocCard
              document={item}
              deleting={deleteMutation.isPending && deletingDocId === item.id}
              onDelete={() => {
                setDeletingDocId(item.id);
                deleteMutation.mutate(item.id);
              }}
            />
          )}
          ListEmptyComponent={
            <EmptyState
              icon={<BookOpen size={26} color={COLORS.primary} />}
              title="No price lists uploaded yet"
              description={`Paste your product price list, catalog, or FAQ so ${BOT_BRAND.name} quotes exact prices.`}
              actionLabel="Add Price List / Catalog"
              onAction={() => setAddOpen(true)}
            />
          }
        />
      )}

      <ModalSheet
        visible={addOpen}
        title={`Teach ${BOT_BRAND.name} Knowledge`}
        onClose={() => setAddOpen(false)}
        footer={
          <Button
            label={`Save & Teach ${BOT_BRAND.name}`}
            variant="primary"
            size="lg"
            fullWidth
            loading={uploadMutation.isPending}
            onPress={handleSave}
          />
        }
      >
        <View className="gap-3.5">
          <Input
            label="Document Title"
            value={title}
            onChangeText={setTitle}
            placeholder="e.g. 2026 Cement & Steel Price List"
            error={errors['title']}
          />

          <View>
            <Text className="mb-1.5 font-sans-medium text-sm text-ink">
              Document Type
            </Text>
            <View className="flex-row flex-wrap gap-2">
              {DOC_TYPES.map((opt) => {
                const active = docType === opt.value;
                return (
                  <TouchableOpacity
                    key={opt.value}
                    onPress={() => {
                      lightTap();
                      setDocType(opt.value);
                    }}
                    className={`min-h-[40px] justify-center rounded-full border px-3.5 ${
                      active
                        ? 'border-primary bg-primary'
                        : 'border-border bg-canvas'
                    }`}
                    accessibilityRole="button"
                  >
                    <Text
                      className={`font-sans-semibold text-xs ${
                        active ? 'text-white' : 'text-secondary'
                      }`}
                    >
                      {opt.label}
                    </Text>
                  </TouchableOpacity>
                );
              })}
            </View>
          </View>

          <Input
            label="Items, Prices & Policies"
            value={rawContent}
            onChangeText={setRawContent}
            multiline
            numberOfLines={6}
            placeholder="Paste item names, rates, GST %, minimum order quantities, or FAQs..."
            error={errors['rawContent']}
          />
        </View>
      </ModalSheet>
    </ScreenWrapper>
  );
}
