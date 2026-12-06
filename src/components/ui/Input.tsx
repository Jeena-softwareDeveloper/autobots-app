import React, { useState } from 'react';
import { Text, TextInput, View, type TextInputProps } from 'react-native';
import { COLORS } from '../../config/theme';

export interface InputProps extends TextInputProps {
  label?: string;
  error?: string;
  helperText?: string;
  rightElement?: React.ReactNode;
  containerClassName?: string;
}

export function Input({
  label,
  error,
  helperText,
  rightElement,
  containerClassName = '',
  className = '',
  editable = true,
  onFocus,
  onBlur,
  ...rest
}: InputProps): React.JSX.Element {
  const [focused, setFocused] = useState(false);

  const borderClass = error
    ? 'border-danger'
    : focused
      ? 'border-jeenu-primary'
      : 'border-border';
  const bgClass = editable ? 'bg-surface' : 'bg-canvas';

  return (
    <View className={containerClassName}>
      {label ? (
        <Text className="mb-1.5 font-sans-medium text-sm text-ink">{label}</Text>
      ) : null}
      <View
        className={`min-h-[48px] flex-row items-center rounded-2xl border px-3.5 ${borderClass} ${bgClass}`}
      >
        <TextInput
          editable={editable}
          placeholderTextColor={COLORS.textMuted}
          onFocus={(event) => {
            setFocused(true);
            onFocus?.(event);
          }}
          onBlur={(event) => {
            setFocused(false);
            onBlur?.(event);
          }}
          className={`flex-1 py-3 font-sans text-base text-ink ${className}`}
          {...rest}
        />
        {rightElement ? <View className="ml-2">{rightElement}</View> : null}
      </View>
      {error ? (
        <Text className="mt-1 font-sans text-xs text-danger">{error}</Text>
      ) : helperText ? (
        <Text className="mt-1 font-sans text-xs text-muted">{helperText}</Text>
      ) : null}
    </View>
  );
}
