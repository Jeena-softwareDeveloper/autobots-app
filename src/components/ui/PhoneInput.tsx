import { BookUser } from 'lucide-react-native';
import React from 'react';
import { Text, TextInput, TouchableOpacity, View } from 'react-native';
import { COLORS } from '../../config/theme';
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
  const borderClass = error ? 'border-danger' : 'border-border';

  return (
    <View className={containerClassName}>
      {label ? (
        <Text className="mb-1.5 font-sans-medium text-sm text-ink">{label}</Text>
      ) : null}
      <View
        className={`min-h-[48px] flex-row items-center rounded-xl border bg-surface pl-3.5 pr-1 ${borderClass}`}
      >
        <View className="mr-2.5 border-r border-border pr-2.5">
          <Text className="font-sans-semibold text-base text-ink">+91</Text>
        </View>
        <TextInput
          value={value}
          onChangeText={(raw) => onChangeText(stripToTenDigits(raw))}
          keyboardType="phone-pad"
          maxLength={10}
          editable={editable}
          placeholder={placeholder}
          placeholderTextColor={COLORS.textMuted}
          className="flex-1 py-3 font-sans text-base text-ink"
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
        <Text className="mt-1 font-sans text-xs text-danger">{error}</Text>
      ) : null}
    </View>
  );
}
