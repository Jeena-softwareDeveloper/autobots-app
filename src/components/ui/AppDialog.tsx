import {
  AlertCircle,
  AlertTriangle,
  Info
} from 'lucide-react-native';
import React, { useCallback, useMemo } from 'react';
import {
  Modal,
  StyleSheet,
  Text,
  TouchableOpacity,
  View
} from 'react-native';
import { lightTap } from '../../native/haptics';
import {
  useDialogStore,
  type DialogOptions,
  type DialogVariant
} from '../../store/dialogStore';
import { useResponsiveScale } from '../../theme/responsive';
import { FONT_FAMILY } from '../../theme/typography';
import { useAppTheme } from '../../theme/useAppTheme';
import { Button } from './Button';

const VARIANT_META: Record<
  DialogVariant,
  { lightBg: string; darkBg: string; lightIcon: string; darkIcon: string }
> = {
  info: {
    lightBg: '#EFF6FF',
    darkBg: '#172554',
    lightIcon: '#2563EB',
    darkIcon: '#93C5FD'
  },
  warning: {
    lightBg: '#FFFBEB',
    darkBg: '#451A03',
    lightIcon: '#D97706',
    darkIcon: '#FCD34D'
  },
  danger: {
    lightBg: '#FEF2F2',
    darkBg: '#2D1215',
    lightIcon: '#DC2626',
    darkIcon: '#F87171'
  }
};

function VariantIcon({
  variant,
  color
}: {
  variant: DialogVariant;
  color: string;
}): React.JSX.Element {
  if (variant === 'danger') {
    return <AlertCircle size={22} strokeWidth={2} color={color} />;
  }
  if (variant === 'warning') {
    return <AlertTriangle size={22} strokeWidth={2} color={color} />;
  }
  return <Info size={22} strokeWidth={2} color={color} />;
}

export interface AppDialogProps {
  visible: boolean;
  title: string;
  message: string;
  variant?: DialogVariant;
  confirmLabel?: string;
  cancelLabel?: string;
  showCancel?: boolean;
  confirmVariant?: 'primary' | 'danger';
  onConfirm?: () => void;
  onCancel?: () => void;
  actions?: DialogOptions['actions'];
}

export function AppDialog({
  visible,
  title,
  message,
  variant = 'info',
  confirmLabel = 'OK',
  cancelLabel = 'Cancel',
  showCancel = true,
  confirmVariant = 'primary',
  onConfirm,
  onCancel,
  actions
}: AppDialogProps): React.JSX.Element {
  const { colors, isDark } = useAppTheme();
  const { rf } = useResponsiveScale();
  const meta = VARIANT_META[variant];

  const handleCancel = useCallback(() => {
    lightTap();
    onCancel?.();
  }, [onCancel]);

  const handleConfirm = useCallback(() => {
    lightTap();
    onConfirm?.();
  }, [onConfirm]);

  const resolvedActions = useMemo(() => {
    if (actions && actions.length > 0) {
      return actions;
    }
    return [
      {
        label: confirmLabel,
        variant: (confirmVariant === 'danger' ? 'danger' : 'primary') as
          | 'primary'
          | 'danger',
        onPress: handleConfirm
      },
      ...(showCancel
        ? [
            {
              label: cancelLabel,
              variant: 'outline' as const,
              onPress: handleCancel
            }
          ]
        : [])
    ];
  }, [
    actions,
    cancelLabel,
    confirmLabel,
    confirmVariant,
    handleCancel,
    handleConfirm,
    showCancel
  ]);

  return (
    <Modal
      visible={visible}
      transparent
      animationType="fade"
      onRequestClose={handleCancel}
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
          onPress={handleCancel}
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
          <View
            style={[
              styles.iconWrap,
              {
                backgroundColor: isDark ? meta.darkBg : meta.lightBg
              }
            ]}
          >
            <VariantIcon
              variant={variant}
              color={isDark ? meta.darkIcon : meta.lightIcon}
            />
          </View>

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

          <View style={styles.actionsCol}>
            {resolvedActions.map((action, index) => {
              const isPrimary =
                action.variant === 'primary' ||
                action.variant === 'danger' ||
                (!action.variant && index === resolvedActions.length - 1);
              return (
                <Button
                  key={`${action.label}-${index}`}
                  label={action.label}
                  variant={
                    action.variant ??
                    (isPrimary
                      ? confirmVariant === 'danger'
                        ? 'danger'
                        : 'primary'
                      : 'outline')
                  }
                  fullWidth
                  onPress={() => {
                    lightTap();
                    action.onPress?.();
                  }}
                  style={styles.actionBtn}
                  accessibilityLabel={action.label}
                />
              );
            })}
          </View>
        </View>
      </View>
    </Modal>
  );
}

/** Renders the global dialog from `useDialogStore`. Mount once at app root. */
export function AppDialogHost(): React.JSX.Element | null {
  const visible = useDialogStore((s) => s.visible);
  const options = useDialogStore((s) => s.options);
  const hideDialog = useDialogStore((s) => s.hideDialog);

  if (!options) {
    return null;
  }

  const variant =
    options.variant ??
    (options.confirmVariant === 'danger' ? 'danger' : 'info');

  return (
    <AppDialog
      visible={visible}
      title={options.title}
      message={options.message}
      variant={variant}
      confirmLabel={options.confirmLabel}
      cancelLabel={options.cancelLabel}
      showCancel={options.showCancel ?? true}
      confirmVariant={options.confirmVariant}
      actions={
        options.actions?.map((action) => ({
          ...action,
          onPress: () => {
            hideDialog();
            action.onPress?.();
          }
        }))
      }
      onConfirm={() => {
        hideDialog();
        options.onConfirm?.();
      }}
      onCancel={() => {
        hideDialog();
        options.onCancel?.();
      }}
    />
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
  actionsCol: {
    gap: 10,
    marginTop: 4
  },
  actionBtn: {
    minHeight: 46
  }
});
