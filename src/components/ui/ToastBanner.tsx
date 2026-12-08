import {
  AlertCircle,
  AlertTriangle,
  CheckCircle2,
  Info,
  X
} from 'lucide-react-native';
import React from 'react';
import { Text, TouchableOpacity, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { COLORS } from '../../config/theme';
import { useToastStore, type ToastType } from '../../store/toastStore';

const TOAST_STYLES: Record<
  ToastType,
  { container: string; text: string; iconColor: string }
> = {
  success: {
    container: 'border-success/30 bg-emerald-50',
    text: 'text-emerald-900',
    iconColor: COLORS.success
  },
  error: {
    container: 'border-danger/30 bg-red-50',
    text: 'text-red-900',
    iconColor: COLORS.danger
  },
  warning: {
    container: 'border-warning/30 bg-orange-50',
    text: 'text-orange-900',
    iconColor: COLORS.warning
  },
  info: {
    container: 'border-jeenu-primary/30 bg-jeenu-mint',
    text: 'text-jeenu-deep',
    iconColor: COLORS.primary
  }
};

function ToastIcon({ type, color }: { type: ToastType; color: string }): React.JSX.Element {
  switch (type) {
    case 'success':
      return <CheckCircle2 size={20} color={color} />;
    case 'error':
      return <AlertCircle size={20} color={color} />;
    case 'warning':
      return <AlertTriangle size={20} color={color} />;
    case 'info':
      return <Info size={20} color={color} />;
  }
}

export function ToastBanner(): React.JSX.Element | null {
  const toast = useToastStore((state) => state.toast);
  const hideToast = useToastStore((state) => state.hideToast);
  const insets = useSafeAreaInsets();

  if (!toast) {
    return null;
  }

  const style = TOAST_STYLES[toast.type];

  return (
    <View
      pointerEvents="box-none"
      style={{ top: Math.max(insets.top + 8, 16), elevation: 12 }}
      className="absolute left-4 right-4 z-50"
    >
      <View
        className={`min-h-[48px] flex-row items-center rounded-xl border px-3.5 py-2.5 ${style.container}`}
      >
        <ToastIcon type={toast.type} color={style.iconColor} />
        <Text className={`ml-2.5 flex-1 font-sans-medium text-sm ${style.text}`}>
          {toast.message}
        </Text>
        <TouchableOpacity
          onPress={hideToast}
          className="ml-2 min-h-[36px] min-w-[36px] items-center justify-center"
          accessibilityRole="button"
          accessibilityLabel="Dismiss notification"
        >
          <X size={18} color={COLORS.textSecondary} />
        </TouchableOpacity>
      </View>
    </View>
  );
}
