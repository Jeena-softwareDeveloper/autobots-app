import { FileText, Trash2 } from 'lucide-react-native';
import React from 'react';
import { Text, TouchableOpacity, View } from 'react-native';
import { COLORS } from '../../config/theme';
import type { KnowledgeDocument } from '../../types/tenant.types';
import { formatShortDate } from '../../utils/date';
import { Badge } from '../ui/Badge';
import { Card } from '../ui/Card';
import { StatusPill } from '../ui/StatusPill';

export interface KnowledgeDocCardProps {
  document: KnowledgeDocument;
  deleting?: boolean;
  onDelete: () => void;
}

export function KnowledgeDocCard({
  document,
  deleting = false,
  onDelete
}: KnowledgeDocCardProps): React.JSX.Element {
  return (
    <Card className="mb-3">
      <View className="flex-row items-start justify-between">
        <View className="flex-1 flex-row items-start pr-2">
          <View className="mt-0.5 h-9 w-9 items-center justify-center rounded-xl bg-primary/10">
            <FileText size={18} color={COLORS.primary} />
          </View>
          <View className="ml-3 flex-1">
            <Text numberOfLines={2} className="font-heading text-sm text-ink">
              {document.title}
            </Text>
            <View className="mt-1.5 flex-row flex-wrap items-center gap-2">
              <Badge label={document.docType.replace('_', ' ')} tone="neutral" />
              <StatusPill status={document.status} />
            </View>
            <Text className="mt-1.5 font-sans text-[11px] text-muted">
              Uploaded by {document.uploadedBy.fullName || 'Owner'} •{' '}
              {formatShortDate(document.createdAt)}
            </Text>
          </View>
        </View>

        <TouchableOpacity
          onPress={onDelete}
          disabled={deleting}
          className="min-h-[48px] min-w-[48px] items-center justify-center rounded-xl"
          accessibilityRole="button"
          accessibilityLabel={`Delete ${document.title}`}
        >
          <Trash2 size={18} color={COLORS.danger} />
        </TouchableOpacity>
      </View>
    </Card>
  );
}
