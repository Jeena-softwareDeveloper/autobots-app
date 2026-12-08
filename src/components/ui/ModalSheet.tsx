import { X } from 'lucide-react-native';
import React, { useEffect, useState } from 'react';
import {
  Keyboard,
  KeyboardAvoidingView,
  Modal,
  Platform,
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  useWindowDimensions,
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
  const { height: windowHeight } = useWindowDimensions();
  const { colors, isDark } = useAppTheme();
  const { rf } = useResponsiveScale();
  const [keyboardHeight, setKeyboardHeight] = useState(0);

  useEffect(() => {
    if (!visible) {
      setKeyboardHeight(0);
      return;
    }

    const showEvent = Platform.OS === 'ios' ? 'keyboardWillShow' : 'keyboardDidShow';
    const hideEvent = Platform.OS === 'ios' ? 'keyboardWillHide' : 'keyboardDidHide';

    const showSub = Keyboard.addListener(showEvent, (event) => {
      setKeyboardHeight(event.endCoordinates?.height ?? 0);
    });
    const hideSub = Keyboard.addListener(hideEvent, () => {
      setKeyboardHeight(0);
    });

    return () => {
      showSub.remove();
      hideSub.remove();
    };
  }, [visible]);

  const effectiveKeyboardInset = Platform.OS === 'android' ? keyboardHeight : 0;
  const maxSheetHeight = Math.max(
    260,
    Math.floor(windowHeight - effectiveKeyboardInset - Math.max(insets.top, 20))
  );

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
            paddingBottom: effectiveKeyboardInset,
            backgroundColor: isDark
              ? 'rgba(0, 0, 0, 0.48)'
              : 'rgba(15, 23, 42, 0.14)'
          }
        ]}
      >
        <TouchableOpacity
          activeOpacity={1}
          style={styles.dismissArea}
          onPress={() => {
            Keyboard.dismiss();
            onClose();
          }}
          accessibilityRole="button"
          accessibilityLabel="Close sheet"
        />
        <View
          style={[
            styles.sheet,
            {
              maxHeight: maxSheetHeight,
              backgroundColor: colors.surface,
              borderColor: colors.border,
              paddingBottom:
                footer || effectiveKeyboardInset > 0
                  ? 0
                  : Math.max(insets.bottom, 14)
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
                Keyboard.dismiss();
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

          <ScrollView
            style={styles.bodyScroll}
            contentContainerStyle={[
              styles.body,
              effectiveKeyboardInset > 0 ? styles.bodyKeyboardOpen : undefined
            ]}
            keyboardShouldPersistTaps="handled"
            keyboardDismissMode="interactive"
            showsVerticalScrollIndicator={false}
            nestedScrollEnabled
          >
            {children}
          </ScrollView>
          {footer ? (
            <SafeBottomContainer
              style={
                effectiveKeyboardInset > 0 ? styles.footerKeyboardOpen : undefined
              }
            >
              {footer}
            </SafeBottomContainer>
          ) : null}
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
  bodyScroll: {
    flexGrow: 0,
    flexShrink: 1
  },
  body: {
    paddingHorizontal: 20,
    paddingTop: 16,
    paddingBottom: 16
  },
  bodyKeyboardOpen: {
    paddingBottom: 14
  },
  footerKeyboardOpen: {
    paddingBottom: 10
  }
});
