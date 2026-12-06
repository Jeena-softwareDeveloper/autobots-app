import { X } from 'lucide-react-native';
import React from 'react';
import {
  KeyboardAvoidingView,
  Modal,
  Platform,
  Pressable,
  StyleSheet,
  Text,
  View
} from 'react-native';
import { COLORS } from '../../config/theme';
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
  return (
    <Modal
      visible={visible}
      transparent
      animationType="slide"
      onRequestClose={onClose}
      statusBarTranslucent
    >
      <KeyboardAvoidingView
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
        className="flex-1 justify-end bg-black/40"
      >
        <Pressable className="flex-1" onPress={onClose} />
        <View className="max-h-[88%] rounded-t-2xl bg-surface">
          <View className="items-center pt-2.5">
            <View className="h-1 w-9 rounded-full bg-slate-300" />
          </View>
          <View
            style={{ borderBottomWidth: StyleSheet.hairlineWidth, borderBottomColor: COLORS.border }}
            className="flex-row items-center justify-between px-5 py-3"
          >
            <Text
              style={{ fontSize: 17, fontWeight: '600', letterSpacing: -0.2 }}
              className="flex-1 text-ink"
            >
              {title}
            </Text>
            <Pressable
              onPress={onClose}
              android_ripple={{ color: 'rgba(0, 0, 0, 0.06)', borderless: true }}
              style={({ pressed }) => (pressed ? { opacity: 0.72 } : undefined)}
              className="min-h-[48px] min-w-[48px] items-center justify-center rounded-full"
              accessibilityRole="button"
              accessibilityLabel="Close modal"
            >
              <X size={20} strokeWidth={1.75} color={COLORS.textSecondary} />
            </Pressable>
          </View>
          <View className="px-5 py-4">{children}</View>
          {footer ? <SafeBottomContainer>{footer}</SafeBottomContainer> : null}
        </View>
      </KeyboardAvoidingView>
    </Modal>
  );
}
