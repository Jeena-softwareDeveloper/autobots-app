import { Search, X } from 'lucide-react-native';
import React, { useEffect, useState } from 'react';
import { TextInput, TouchableOpacity, View } from 'react-native';
import { COLORS } from '../../config/theme';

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
      className={`h-10 flex-row items-center rounded-full bg-canvas pl-3.5 pr-1 ${containerClassName}`}
    >
      <Search size={16} strokeWidth={1.75} color={COLORS.textMuted} />
      <TextInput
        value={currentValue}
        onChangeText={handleChange}
        placeholder={placeholder}
        placeholderTextColor={COLORS.textMuted}
        returnKeyType="search"
        style={{ fontSize: 14 }}
        className="ml-2 flex-1 py-1 text-ink"
      />
      {currentValue.length > 0 ? (
        <TouchableOpacity
          onPress={() => handleChange('')}
          activeOpacity={0.75}
          className="min-h-[48px] min-w-[48px] items-center justify-center"
          accessibilityRole="button"
          accessibilityLabel="Clear search"
        >
          <X size={18} color={COLORS.textSecondary} />
        </TouchableOpacity>
      ) : null}
    </View>
  );
}
