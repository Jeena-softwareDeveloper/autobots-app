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
import {
  useActionSheetStore,
  type ActionSheetOption,
  type ActionSheetOptions
} from '../../store/actionSheetStore';
import { useResponsiveScale } from '../../theme/responsive';
import { FONT_FAMILY } from '../../theme/typography';
import { useAppTheme } from '../../theme/useAppTheme';

export interface ActionSheetProps {
  visible: boolean;
  title: string;
  subtitle?: string;
  options: ActionSheetOption[];
  cancelLabel?: string;
  onClose: () => void;
}

export function ActionSheet({
  visible,
  title,
  subtitle,
  options,
  cancelLabel = 'Cancel',
  onClose
}: ActionSheetProps): React.JSX.Element {
  const insets = useSafeAreaInsets();
  const { colors, isDark } = useAppTheme();
  const { rf } = useResponsiveScale();

  const handleClose = useCallback(() => {
    lightTap();
    onClose();
  }, [onClose]);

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
          accessibilityLabel="Dismiss action sheet"
        />

        <View
          style={[
            styles.sheet,
            {
              backgroundColor: colors.surface,
              borderColor: isDark ? '#2A2A2E' : '#E8EEF5',
              paddingBottom: Math.max(insets.bottom, 14)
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
              {title}
            </Text>
            {subtitle ? (
              <Text
                style={[
                  styles.subtitle,
                  { fontSize: rf(13), color: colors.textSecondary }
                ]}
              >
                {subtitle}
              </Text>
            ) : null}
          </View>

          <View style={styles.list}>
            {options.map((option, index) => (
              <TouchableOpacity
                key={option.key}
                activeOpacity={0.78}
                onPress={() => {
                  lightTap();
                  onClose();
                  option.onPress();
                }}
                style={[
                  styles.row,
                  {
                    borderBottomColor: colors.border,
                    borderBottomWidth:
                      index === options.length - 1 ? 0 : StyleSheet.hairlineWidth
                  }
                ]}
                accessibilityRole="button"
                accessibilityLabel={option.label}
              >
                {option.icon ? (
                  <View
                    style={[
                      styles.iconWrap,
                      {
                        backgroundColor: option.destructive
                          ? isDark
                            ? '#2D1215'
                            : '#FEF2F2'
                          : isDark
                            ? '#172554'
                            : '#EFF6FF'
                      }
                    ]}
                  >
                    {option.icon}
                  </View>
                ) : null}
                <View style={styles.rowText}>
                  <Text
                    style={[
                      styles.rowLabel,
                      {
                        fontSize: rf(15),
                        color: option.destructive
                          ? isDark
                            ? '#F87171'
                            : '#DC2626'
                          : colors.textPrimary
                      }
                    ]}
                  >
                    {option.label}
                  </Text>
                  {option.subtitle ? (
                    <Text
                      style={[
                        styles.rowSubtitle,
                        { fontSize: rf(12.5), color: colors.textMuted }
                      ]}
                    >
                      {option.subtitle}
                    </Text>
                  ) : null}
                </View>
              </TouchableOpacity>
            ))}
          </View>

          <TouchableOpacity
            activeOpacity={0.8}
            onPress={handleClose}
            style={[
              styles.cancelBtn,
              {
                backgroundColor: isDark ? '#27272A' : '#F1F5F9'
              }
            ]}
            accessibilityRole="button"
            accessibilityLabel={cancelLabel}
          >
            <Text
              style={[
                styles.cancelLabel,
                { fontSize: rf(15), color: colors.textSecondary }
              ]}
            >
              {cancelLabel}
            </Text>
          </TouchableOpacity>
        </View>
      </View>
    </Modal>
  );
}

/** Global host for imperative `useActionSheet().show(...)`. */
export function ActionSheetHost(): React.JSX.Element | null {
  const visible = useActionSheetStore((s) => s.visible);
  const options = useActionSheetStore((s) => s.options);
  const hideActionSheet = useActionSheetStore((s) => s.hideActionSheet);

  if (!options) {
    return null;
  }

  return (
    <ActionSheet
      visible={visible}
      title={options.title}
      subtitle={options.subtitle}
      options={options.options}
      cancelLabel={options.cancelLabel}
      onClose={hideActionSheet}
    />
  );
}

export type { ActionSheetOption, ActionSheetOptions };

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
    paddingHorizontal: 16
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
    paddingHorizontal: 8,
    paddingTop: 8,
    paddingBottom: 12,
    gap: 4
  },
  title: {
    fontFamily: FONT_FAMILY.bold,
    letterSpacing: -0.2
  },
  subtitle: {
    fontFamily: FONT_FAMILY.regular,
    lineHeight: 18
  },
  list: {
    borderRadius: 16,
    overflow: 'hidden'
  },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    minHeight: 56,
    paddingVertical: 12,
    paddingHorizontal: 8
  },
  iconWrap: {
    width: 40,
    height: 40,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center'
  },
  rowText: {
    flex: 1,
    gap: 2
  },
  rowLabel: {
    fontFamily: FONT_FAMILY.semibold
  },
  rowSubtitle: {
    fontFamily: FONT_FAMILY.regular
  },
  cancelBtn: {
    marginTop: 10,
    minHeight: 48,
    borderRadius: 14,
    alignItems: 'center',
    justifyContent: 'center'
  },
  cancelLabel: {
    fontFamily: FONT_FAMILY.semibold
  }
});
