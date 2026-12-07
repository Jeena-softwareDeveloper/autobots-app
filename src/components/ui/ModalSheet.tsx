import { X } from 'lucide-react-native';
import React from 'react';
import {
  KeyboardAvoidingView,
  Modal,
  Platform,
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
import { SafeBottomContainer } from '../layout/SafeBottomContainer';

export interface ModalSheetProps {
  visible: boolean;
  title: string;
  onClose: () => void;
  children: React.ReactNode;
  footer?: React.ReactNode;
}

export function ModalSheet({
  visible,
  title,
  onClose,
  children,
  footer
}: ModalSheetProps): React.JSX.Element {
  const insets = useSafeAreaInsets();
  const { colors, isDark } = useAppTheme();
  const { rf } = useResponsiveScale();

  return (
    <Modal
      visible={visible}
      transparent
      animationType="fade"
      onRequestClose={onClose}
      statusBarTranslucent
    >
      <KeyboardAvoidingView
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
        style={[
          styles.backdrop,
          {
            backgroundColor: isDark
              ? 'rgba(0, 0, 0, 0.48)'
              : 'rgba(15, 23, 42, 0.14)'
          }
        ]}
      >
        <TouchableOpacity
          activeOpacity={1}
          style={styles.dismissArea}
          onPress={onClose}
          accessibilityRole="button"
          accessibilityLabel="Close sheet"
        />
        <View
          style={[
            styles.sheet,
            {
              backgroundColor: colors.surface,
              borderColor: colors.border,
              paddingBottom: footer ? 0 : Math.max(insets.bottom, 14)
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

          <View
            style={[
              styles.headerRow,
              { borderBottomColor: colors.border }
            ]}
          >
            <Text
              numberOfLines={1}
              style={[
                styles.title,
                { fontSize: rf(16.5), color: colors.textPrimary }
              ]}
            >
              {title}
            </Text>
            <TouchableOpacity
              activeOpacity={0.74}
              onPress={() => {
                lightTap();
                onClose();
              }}
              hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
              style={[
                styles.closeBtn,
                { backgroundColor: isDark ? '#27272A' : '#F1F5F9' }
              ]}
              accessibilityRole="button"
              accessibilityLabel="Close modal"
            >
              <X size={18} strokeWidth={2} color={colors.textPrimary} />
            </TouchableOpacity>
          </View>

          <View style={styles.body}>{children}</View>
          {footer ? <SafeBottomContainer>{footer}</SafeBottomContainer> : null}
        </View>
      </KeyboardAvoidingView>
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
    maxHeight: '88%',
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    borderTopWidth: 1,
    borderLeftWidth: 1,
    borderRightWidth: 1
  },
  handleWrap: {
    alignItems: 'center',
    paddingTop: 10
  },
  handle: {
    width: 36,
    height: 4,
    borderRadius: 2
  },
  headerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 20,
    paddingVertical: 12,
    borderBottomWidth: StyleSheet.hairlineWidth,
    gap: 10
  },
  title: {
    flex: 1,
    fontFamily: FONT_FAMILY.bold,
    letterSpacing: -0.2
  },
  closeBtn: {
    width: 34,
    height: 34,
    borderRadius: 17,
    alignItems: 'center',
    justifyContent: 'center',
    flexShrink: 0
  },
  body: {
    paddingHorizontal: 20,
    paddingVertical: 16
  }
});
