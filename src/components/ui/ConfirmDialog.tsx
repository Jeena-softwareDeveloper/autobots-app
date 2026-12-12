import React from 'react';
import {
  Modal,
  StyleSheet,
  Text,
  TouchableOpacity,
  View
} from 'react-native';
import { lightTap } from '../../native/haptics';
import { useResponsiveScale } from '../../theme/responsive';
import { FONT_FAMILY } from '../../theme/typography';
import { useAppTheme } from '../../theme/useAppTheme';
import { Button } from './Button';

export interface ConfirmDialogProps {
  visible: boolean;
  title: string;
  message: string;
  confirmLabel?: string;
  cancelLabel?: string;
  confirmVariant?: 'primary' | 'danger';
  icon?: React.ReactNode;
  onConfirm: () => void;
  onCancel: () => void;
}

export function ConfirmDialog({
  visible,
  title,
  message,
  confirmLabel = 'Confirm',
  cancelLabel = 'Cancel',
  confirmVariant = 'primary',
  icon,
  onConfirm,
  onCancel
}: ConfirmDialogProps): React.JSX.Element {
  const { colors, isDark } = useAppTheme();
  const { rf } = useResponsiveScale();

  return (
    <Modal
      visible={visible}
      transparent
      animationType="fade"
      onRequestClose={onCancel}
      statusBarTranslucent
    >
      <View
        style={[
          styles.backdrop,
          {
            backgroundColor: isDark
              ? 'rgba(0, 0, 0, 0.62)'
              : 'rgba(15, 23, 42, 0.28)'
          }
        ]}
      >
        <TouchableOpacity
          activeOpacity={1}
          style={styles.dismissArea}
          onPress={() => {
            lightTap();
            onCancel();
          }}
          accessibilityRole="button"
          accessibilityLabel="Dismiss dialog"
        />

        <View
          style={[
            styles.card,
            {
              backgroundColor: colors.surface,
              borderColor: isDark ? '#2A2A2E' : '#E8EEF5'
            }
          ]}
          accessibilityRole="alert"
        >
          {icon ? (
            <View
              style={[
                styles.iconWrap,
                {
                  backgroundColor:
                    confirmVariant === 'danger'
                      ? isDark
                        ? '#2D1215'
                        : '#FEF2F2'
                      : isDark
                        ? '#172554'
                        : '#EFF6FF'
                }
              ]}
            >
              {icon}
            </View>
          ) : null}

          <Text
            style={[
              styles.title,
              { fontSize: rf(18), color: colors.textPrimary }
            ]}
          >
            {title}
          </Text>

          <Text
            style={[
              styles.message,
              { fontSize: rf(14), color: colors.textSecondary }
            ]}
          >
            {message}
          </Text>

          <View style={styles.actionsRow}>
            <Button
              label={cancelLabel}
              variant="outline"
              onPress={() => {
                lightTap();
                onCancel();
              }}
              style={styles.actionBtn}
              accessibilityLabel={cancelLabel}
            />
            <Button
              label={confirmLabel}
              variant={confirmVariant}
              onPress={() => {
                lightTap();
                onConfirm();
              }}
              style={styles.actionBtn}
              accessibilityLabel={confirmLabel}
            />
          </View>
        </View>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  backdrop: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    paddingHorizontal: 28
  },
  dismissArea: {
    ...StyleSheet.absoluteFill
  },
  card: {
    width: '100%',
    maxWidth: 360,
    borderRadius: 22,
    borderWidth: 1,
    paddingHorizontal: 22,
    paddingTop: 24,
    paddingBottom: 18,
    gap: 10,
    shadowColor: '#0F172A',
    shadowOpacity: 0.14,
    shadowRadius: 24,
    shadowOffset: { width: 0, height: 10 },
    elevation: 8
  },
  iconWrap: {
    width: 48,
    height: 48,
    borderRadius: 16,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 4
  },
  title: {
    fontFamily: FONT_FAMILY.bold,
    letterSpacing: -0.3
  },
  message: {
    fontFamily: FONT_FAMILY.regular,
    lineHeight: 21,
    marginBottom: 8
  },
  actionsRow: {
    flexDirection: 'row',
    gap: 10,
    marginTop: 4
  },
  actionBtn: {
    flex: 1,
    minHeight: 44
  }
});
