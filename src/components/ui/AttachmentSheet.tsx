import {
  Camera,
  FileText,
  Image as ImageIcon,
  LayoutGrid
} from 'lucide-react-native';
import React, { useCallback } from 'react';
import {
  Modal,
  StyleSheet,
  Text,
  TouchableOpacity,
  View
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { lightTap } from '../../native/haptics';
import { useResponsiveScale } from '../../theme/responsive';
import { FONT_FAMILY } from '../../theme/typography';
import { useAppTheme } from '../../theme/useAppTheme';

export type AttachmentSheetAction = 'camera' | 'gallery' | 'pdf' | 'more';

export interface AttachmentSheetProps {
  visible: boolean;
  assistantName: string;
  onClose: () => void;
  onSelect: (action: AttachmentSheetAction) => void;
  /** Show "More options" tile (e.g. price list / billing shortcuts). */
  showMoreOptions?: boolean;
}

const TILES: Array<{
  key: AttachmentSheetAction;
  label: string;
  hint: string;
}> = [
  { key: 'camera', label: 'Camera', hint: 'Take a photo' },
  { key: 'gallery', label: 'Photo Gallery', hint: 'Choose from library' },
  { key: 'pdf', label: 'PDF / Document', hint: 'Attach a PDF' }
];

function TileIcon({
  action,
  color
}: {
  action: AttachmentSheetAction;
  color: string;
}): React.JSX.Element {
  if (action === 'camera') {
    return <Camera size={22} strokeWidth={2} color={color} />;
  }
  if (action === 'gallery') {
    return <ImageIcon size={22} strokeWidth={2} color={color} />;
  }
  if (action === 'more') {
    return <LayoutGrid size={22} strokeWidth={2} color={color} />;
  }
  return <FileText size={22} strokeWidth={2} color={color} />;
}

export function AttachmentSheet({
  visible,
  assistantName,
  onClose,
  onSelect,
  showMoreOptions = false
}: AttachmentSheetProps): React.JSX.Element {
  const insets = useSafeAreaInsets();
  const { colors, isDark } = useAppTheme();
  const { rf } = useResponsiveScale();

  const handleClose = useCallback(() => {
    lightTap();
    onClose();
  }, [onClose]);

  const tiles = showMoreOptions
    ? [
        ...TILES,
        {
          key: 'more' as const,
          label: 'More options',
          hint: 'Catalog, billing & uploads'
        }
      ]
    : TILES;

  return (
    <Modal
      visible={visible}
      transparent
      animationType="slide"
      onRequestClose={handleClose}
      statusBarTranslucent
    >
      <View
        style={[
          styles.backdrop,
          {
            backgroundColor: isDark
              ? 'rgba(0, 0, 0, 0.55)'
              : 'rgba(15, 23, 42, 0.32)'
          }
        ]}
      >
        <TouchableOpacity
          activeOpacity={1}
          style={styles.dismissArea}
          onPress={handleClose}
          accessibilityRole="button"
          accessibilityLabel="Dismiss attachment sheet"
        />

        <View
          style={[
            styles.sheet,
            {
              backgroundColor: colors.surface,
              borderColor: isDark ? '#2A2A2E' : '#E8EEF5',
              paddingBottom: Math.max(insets.bottom, 16)
            }
          ]}
        >
          <View style={styles.handleWrap}>
            <View
              style={[
                styles.handle,
                { backgroundColor: isDark ? '#3F3F46' : '#CBD5E1' }
              ]}
            />
          </View>

          <View style={styles.header}>
            <Text
              style={[
                styles.title,
                { fontSize: rf(17), color: colors.textPrimary }
              ]}
            >
              Attach to chat
            </Text>
            <Text
              style={[
                styles.subtitle,
                { fontSize: rf(13.5), color: colors.textSecondary }
              ]}
            >
              {`Upload photos or PDFs for ${assistantName} to read`}
            </Text>
          </View>

          <View style={styles.grid}>
            {tiles.map((tile) => (
              <TouchableOpacity
                key={tile.key}
                activeOpacity={0.82}
                onPress={() => {
                  lightTap();
                  onClose();
                  onSelect(tile.key);
                }}
                style={[
                  styles.tile,
                  {
                    backgroundColor: isDark ? '#18181B' : '#EFF6FF',
                    borderColor: isDark ? '#27272A' : '#DBEAFE'
                  }
                ]}
                accessibilityRole="button"
                accessibilityLabel={tile.label}
              >
                <View
                  style={[
                    styles.tileIcon,
                    {
                      backgroundColor: isDark ? '#172554' : '#FFFFFF'
                    }
                  ]}
                >
                  <TileIcon
                    action={tile.key}
                    color={isDark ? '#93C5FD' : '#2563EB'}
                  />
                </View>
                <Text
                  style={[
                    styles.tileLabel,
                    { fontSize: rf(13.5), color: colors.textPrimary }
                  ]}
                >
                  {tile.label}
                </Text>
                <Text
                  numberOfLines={1}
                  style={[
                    styles.tileHint,
                    { fontSize: rf(11.5), color: colors.textMuted }
                  ]}
                >
                  {tile.hint}
                </Text>
              </TouchableOpacity>
            ))}
          </View>
        </View>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  backdrop: {
    flex: 1,
    justifyContent: 'flex-end'
  },
  dismissArea: {
    flex: 1
  },
  sheet: {
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    borderTopWidth: 1,
    borderLeftWidth: 1,
    borderRightWidth: 1,
    paddingHorizontal: 18
  },
  handleWrap: {
    alignItems: 'center',
    paddingTop: 10,
    paddingBottom: 4
  },
  handle: {
    width: 36,
    height: 4,
    borderRadius: 2
  },
  header: {
    paddingHorizontal: 4,
    paddingTop: 8,
    paddingBottom: 16,
    gap: 6
  },
  title: {
    fontFamily: FONT_FAMILY.bold,
    letterSpacing: -0.25
  },
  subtitle: {
    fontFamily: FONT_FAMILY.regular,
    lineHeight: 19
  },
  grid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 10
  },
  tile: {
    width: '47.5%',
    flexGrow: 1,
    minWidth: 140,
    borderRadius: 18,
    borderWidth: 1,
    paddingHorizontal: 14,
    paddingVertical: 16,
    gap: 8
  },
  tileIcon: {
    width: 44,
    height: 44,
    borderRadius: 14,
    alignItems: 'center',
    justifyContent: 'center'
  },
  tileLabel: {
    fontFamily: FONT_FAMILY.semibold
  },
  tileHint: {
    fontFamily: FONT_FAMILY.regular
  }
});
