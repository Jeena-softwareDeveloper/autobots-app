import React from 'react';
import { Image, Text, TouchableOpacity, View } from 'react-native';

export interface AvatarProps {
  fullName?: string | null;
  avatarUrl?: string | null;
  size?: 'sm' | 'md' | 'lg';
  onPress?: () => void;
}

const SIZE_CLASSES: Record<NonNullable<AvatarProps['size']>, string> = {
  sm: 'h-8 w-8',
  md: 'h-12 w-12',
  lg: 'h-14 w-14'
};

const TEXT_CLASSES: Record<NonNullable<AvatarProps['size']>, string> = {
  sm: 'text-xs',
  md: 'text-sm',
  lg: 'text-base'
};

function deriveInitials(fullName?: string | null): string {
  const cleaned = fullName?.trim() ?? '';
  if (!cleaned) {
    return 'U';
  }
  const parts = cleaned.split(/\s+/).filter((p) => p.length > 0);
  if (parts.length === 1) {
    return (parts[0] ?? 'U').slice(0, 2).toUpperCase();
  }
  const first = parts[0]?.[0] ?? '';
  const last = parts[parts.length - 1]?.[0] ?? '';
  return `${first}${last}`.toUpperCase() || 'U';
}

export function Avatar({
  fullName,
  avatarUrl,
  size = 'md',
  onPress
}: AvatarProps): React.JSX.Element {
  const initials = deriveInitials(fullName);
  const sizeClass = SIZE_CLASSES[size];
  const textClass = TEXT_CLASSES[size];

  const content = avatarUrl ? (
    <Image
      source={{ uri: avatarUrl }}
      className={`${sizeClass} rounded-full bg-primary-soft`}
      accessibilityLabel={fullName ?? 'Profile avatar'}
    />
  ) : (
    <View
      className={`${sizeClass} items-center justify-center rounded-full bg-primary-soft`}
    >
      <Text
        style={{ fontWeight: '600' }}
        className={`text-primary ${textClass}`}
      >
        {initials}
      </Text>
    </View>
  );

  if (onPress) {
    return (
      <TouchableOpacity
        onPress={onPress}
        activeOpacity={0.75}
        className="min-h-[48px] min-w-[48px] items-center justify-center"
        accessibilityRole="button"
        accessibilityLabel={fullName ? `${fullName} profile` : 'Open profile'}
      >
        {content}
      </TouchableOpacity>
    );
  }

  return content;
}
