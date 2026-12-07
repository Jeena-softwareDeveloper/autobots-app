import { Search, X } from 'lucide-react-native';
import React, { useEffect, useState } from 'react';
import { TextInput, TouchableOpacity, View } from 'react-native';
import { useResponsiveScale } from '../../theme/responsive';
import { useAppTheme } from '../../theme/useAppTheme';

export interface SearchInputProps {
  value?: string;
  onChangeText?: (value: string) => void;
  onDebouncedChange: (value: string) => void;
  debounceMs?: number;
  placeholder?: string;
  containerClassName?: string;
}

export function SearchInput({
  value: controlledValue,
  onChangeText,
  onDebouncedChange,
  debounceMs = 350,
  placeholder = 'Search...',
  containerClassName = ''
}: SearchInputProps): React.JSX.Element {
  const { colors } = useAppTheme();
  const { rf } = useResponsiveScale();
  const [internalValue, setInternalValue] = useState(controlledValue ?? '');
  const currentValue = controlledValue !== undefined ? controlledValue : internalValue;

  useEffect(() => {
    const timer = setTimeout(() => {
      onDebouncedChange(currentValue.trim());
    }, debounceMs);
    return () => clearTimeout(timer);
  }, [currentValue, debounceMs, onDebouncedChange]);

  const handleChange = (next: string): void => {
    if (controlledValue === undefined) {
      setInternalValue(next);
    }
    onChangeText?.(next);
  };

  return (
    <View
      style={{
        backgroundColor: colors.canvas,
        borderColor: colors.border
      }}
      className={`h-10 flex-row items-center rounded-full border pl-3.5 pr-1 ${containerClassName}`}
    >
      <Search size={16} strokeWidth={1.75} color={colors.textMuted} />
      <TextInput
        value={currentValue}
        onChangeText={handleChange}
        placeholder={placeholder}
        placeholderTextColor={colors.textMuted}
        returnKeyType="search"
        style={{ fontSize: rf(14.5), color: colors.textPrimary }}
        className="ml-2 flex-1 py-1"
      />
      {currentValue.length > 0 ? (
        <TouchableOpacity
          onPress={() => handleChange('')}
          activeOpacity={0.75}
          className="min-h-[48px] min-w-[48px] items-center justify-center"
          accessibilityRole="button"
          accessibilityLabel="Clear search"
        >
          <X size={18} color={colors.textSecondary} />
        </TouchableOpacity>
      ) : null}
    </View>
  );
}
