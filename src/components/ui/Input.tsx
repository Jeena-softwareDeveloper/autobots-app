import React, { useState } from 'react';
import {
  StyleSheet,
  Text,
  TextInput,
  View,
  type TextInputProps
} from 'react-native';
import { useResponsiveScale } from '../../theme/responsive';
import { FONT_FAMILY } from '../../theme/typography';
import { useAppTheme } from '../../theme/useAppTheme';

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
  multiline,
  style,
  ...rest
}: InputProps): React.JSX.Element {
  const [focused, setFocused] = useState(false);
  const { colors, isDark } = useAppTheme();
  const { rf } = useResponsiveScale();

  const resolvedBorderColor = error
    ? '#DC2626'
    : focused
      ? '#0052CC'
      : isDark
        ? '#3F3F46'
        : '#CBD5E1';

  return (
    <View style={styles.wrapper} className={containerClassName}>
      {label ? (
        <Text
          style={[
            styles.label,
            { fontSize: rf(13), color: colors.textPrimary }
          ]}
        >
          {label}
        </Text>
      ) : null}
      <View
        style={[
          styles.inputBox,
          multiline ? styles.multilineBox : styles.singleLineBox,
          {
            borderColor: resolvedBorderColor,
            backgroundColor: editable ? colors.surface : colors.canvas
          }
        ]}
      >
        <TextInput
          editable={editable}
          multiline={multiline}
          placeholderTextColor={colors.textMuted}
          onFocus={(event) => {
            setFocused(true);
            onFocus?.(event);
          }}
          onBlur={(event) => {
            setFocused(false);
            onBlur?.(event);
          }}
          style={[
            styles.inputText,
            multiline ? styles.multilineInput : undefined,
            { fontSize: rf(14.5), color: colors.textPrimary },
            style
          ]}
          className={className}
          {...rest}
        />
        {rightElement ? <View style={styles.rightWrap}>{rightElement}</View> : null}
      </View>
      {error ? (
        <Text style={[styles.errorText, { fontSize: rf(12.5) }]}>{error}</Text>
      ) : helperText ? (
        <Text
          style={[
            styles.helperText,
            { fontSize: rf(12.5), color: colors.textMuted }
          ]}
        >
          {helperText}
        </Text>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  wrapper: {
    gap: 6
  },
  label: {
    fontFamily: FONT_FAMILY.semibold
  },
  inputBox: {
    borderRadius: 12,
    borderWidth: 1,
    paddingHorizontal: 14,
    flexDirection: 'row'
  },
  singleLineBox: {
    height: 48,
    alignItems: 'center'
  },
  multilineBox: {
    minHeight: 112,
    paddingVertical: 10,
    alignItems: 'flex-start'
  },
  inputText: {
    flex: 1,
    fontFamily: FONT_FAMILY.regular,
    paddingVertical: 0
  },
  multilineInput: {
    textAlignVertical: 'top',
    paddingTop: 2
  },
  rightWrap: {
    marginLeft: 8
  },
  errorText: {
    fontFamily: FONT_FAMILY.medium,
    color: '#DC2626'
  },
  helperText: {
    fontFamily: FONT_FAMILY.regular
  }
});
