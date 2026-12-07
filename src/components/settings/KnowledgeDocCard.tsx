import {
  FileSpreadsheet,
  FileText,
  Image as ImageIcon,
  Trash2
} from 'lucide-react-native';
import React from 'react';
import {
  ActivityIndicator,
  StyleSheet,
  Text,
  TouchableOpacity,
  View
} from 'react-native';
import { lightTap } from '../../native/haptics';
import { useResponsiveScale } from '../../theme/responsive';
import { FONT_FAMILY } from '../../theme/typography';
import { useAppTheme } from '../../theme/useAppTheme';
import type { KnowledgeDocument } from '../../types/tenant.types';
import { formatShortDate } from '../../utils/date';
import { Badge } from '../ui/Badge';
import { StatusPill } from '../ui/StatusPill';
import { SETTINGS_BLUE, SettingsGroupCard } from './SettingsPrimitives';

export interface KnowledgeDocCardProps {
  document: KnowledgeDocument;
  deleting?: boolean;
  onPress?: () => void;
  onDelete: () => void;
}

const DOC_TYPE_LABELS: Record<KnowledgeDocument['docType'], string> = {
  PRICE_LIST: 'Price List',
  CATALOG: 'Catalog',
  FAQ: 'FAQ',
  POLICY: 'Policy'
};

export function KnowledgeDocCard({
  document,
  deleting = false,
  onPress,
  onDelete
}: KnowledgeDocCardProps): React.JSX.Element {
  const { colors, isDark } = useAppTheme();
  const { rf } = useResponsiveScale();

  const lowerName = (document.fileName ?? '').toLowerCase();
  const mime = (document.mimeType ?? '').toLowerCase();
  const isImage =
    mime.startsWith('image/') ||
    /\.(jpg|jpeg|png|webp|gif|heic)$/.test(lowerName);
  const isSheet =
    mime.includes('spreadsheet') ||
    mime.includes('excel') ||
    mime === 'text/csv' ||
    /\.(xlsx|xls|csv|ods)$/.test(lowerName);

  const iconColor = isImage
    ? isDark
      ? '#A78BFA'
      : '#7C3AED'
    : isSheet
      ? isDark
        ? '#4ADE80'
        : '#16A34A'
      : isDark
        ? '#60A5FA'
        : SETTINGS_BLUE;

  const iconBg = isImage
    ? isDark
      ? '#2E1065'
      : '#F5F3FF'
    : isSheet
      ? isDark
        ? '#052E16'
        : '#ECFDF5'
      : isDark
        ? '#1E293B'
        : '#EFF6FF';

  return (
    <SettingsGroupCard style={styles.cardWrap}>
      <View style={styles.row}>
        <TouchableOpacity
          activeOpacity={0.78}
          onPress={() => {
            lightTap();
            onPress?.();
          }}
          disabled={!onPress}
          style={styles.leftMain}
          accessibilityRole="button"
          accessibilityLabel={`View ${document.title}`}
        >
          <View style={[styles.iconBox, { backgroundColor: iconBg }]}>
            {isImage ? (
              <ImageIcon size={18} strokeWidth={2} color={iconColor} />
            ) : isSheet ? (
              <FileSpreadsheet size={18} strokeWidth={2} color={iconColor} />
            ) : (
              <FileText size={18} strokeWidth={2} color={iconColor} />
            )}
          </View>

          <View style={styles.textWrap}>
            <Text
              numberOfLines={2}
              style={[
                styles.title,
                { fontSize: rf(15), color: colors.textPrimary }
              ]}
            >
              {document.title}
            </Text>
            {document.fileName ? (
              <Text
                numberOfLines={1}
                style={[styles.fileNameMeta, { fontSize: rf(12), color: colors.textSecondary }]}
              >
                {document.fileName}
              </Text>
            ) : null}
            <View style={styles.badgesRow}>
              <Badge
                label={DOC_TYPE_LABELS[document.docType] ?? document.docType}
                tone="neutral"
              />
              <StatusPill status={document.status} />
            </View>
            <Text
              numberOfLines={1}
              style={[styles.meta, { fontSize: rf(12) }]}
            >
              Added {formatShortDate(document.createdAt)}
            </Text>
          </View>
        </TouchableOpacity>

        <TouchableOpacity
          activeOpacity={0.74}
          onPress={() => {
            lightTap();
            onDelete();
          }}
          disabled={deleting}
          style={[
            styles.deleteBtn,
            { backgroundColor: isDark ? '#2D1215' : '#FEF2F2' }
          ]}
          accessibilityRole="button"
          accessibilityLabel={`Delete ${document.title}`}
        >
          {deleting ? (
            <ActivityIndicator
              size="small"
              color={isDark ? '#F87171' : '#DC2626'}
            />
          ) : (
            <Trash2
              size={17}
              strokeWidth={2}
              color={isDark ? '#F87171' : '#DC2626'}
            />
          )}
        </TouchableOpacity>
      </View>
    </SettingsGroupCard>
  );
}

const styles = StyleSheet.create({
  cardWrap: {
    marginBottom: 12
  },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    padding: 14,
    gap: 10
  },
  leftMain: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 12
  },
  iconBox: {
    width: 40,
    height: 40,
    borderRadius: 10,
    alignItems: 'center',
    justifyContent: 'center',
    flexShrink: 0,
    marginTop: 2
  },
  textWrap: {
    flex: 1,
    gap: 5
  },
  title: {
    fontFamily: FONT_FAMILY.semibold
  },
  fileNameMeta: {
    fontFamily: FONT_FAMILY.regular
  },
  badgesRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    alignItems: 'center',
    gap: 6
  },
  meta: {
    fontFamily: FONT_FAMILY.regular,
    color: '#64748B'
  },
  deleteBtn: {
    width: 44,
    height: 44,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
    flexShrink: 0
  }
});
