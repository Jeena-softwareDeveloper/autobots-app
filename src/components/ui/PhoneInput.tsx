import { BookUser } from 'lucide-react-native';
import React from 'react';
import { Text, TextInput, TouchableOpacity, View } from 'react-native';
import { COLORS } from '../../config/theme';
import { useResponsiveScale } from '../../theme/responsive';
import { useAppTheme } from '../../theme/useAppTheme';
import { stripToTenDigits } from '../../utils/phone';

export interface PhoneInputProps {
  label?: string;
  value: string;
  onChangeText: (digits: string) => void;
  error?: string;
  placeholder?: string;
  onPressContacts?: () => void;
  editable?: boolean;
  containerClassName?: string;
}

export function PhoneInput({
  label,
  value,
  onChangeText,
  error,
  placeholder = '98765 43210',
  onPressContacts,
  editable = true,
  containerClassName = ''
}: PhoneInputProps): React.JSX.Element {
  const { colors } = useAppTheme();
  const { rf } = useResponsiveScale();

  return (
    <View className={containerClassName}>
      {label ? (
        <Text
          style={{ fontSize: rf(14), color: colors.textPrimary }}
          className="mb-1.5 font-sans-medium"
        >
          {label}
        </Text>
      ) : null}
      <View
        style={{
          backgroundColor: editable ? colors.surface : colors.canvas,
          borderColor: error ? '#C81E1E' : colors.border
        }}
        className="min-h-[48px] flex-row items-center rounded-xl border pl-3.5 pr-1"
      >
        <View
          style={{ borderColor: colors.border }}
          className="mr-2.5 border-r pr-2.5"
        >
          <Text
            style={{ fontSize: rf(15.5), color: colors.textPrimary }}
            className="font-sans-semibold"
          >
            +91
          </Text>
        </View>
        <TextInput
          value={value}
          onChangeText={(raw) => onChangeText(stripToTenDigits(raw))}
          keyboardType="phone-pad"
          maxLength={10}
          editable={editable}
          placeholder={placeholder}
          placeholderTextColor={colors.textMuted}
          style={{ fontSize: rf(15.5), color: colors.textPrimary }}
          className="flex-1 py-3 font-sans"
        />
        {onPressContacts ? (
          <TouchableOpacity
            onPress={onPressContacts}
            activeOpacity={0.75}
            className="min-h-[48px] min-w-[48px] items-center justify-center rounded-lg"
            accessibilityRole="button"
            accessibilityLabel="Pick phone number from contacts"
          >
            <BookUser size={20} color={COLORS.primary} />
          </TouchableOpacity>
        ) : null}
      </View>
      {error ? (
        <Text style={{ fontSize: rf(12.5) }} className="mt-1 font-sans text-danger">
          {error}
        </Text>
      ) : null}
    </View>
  );
}
