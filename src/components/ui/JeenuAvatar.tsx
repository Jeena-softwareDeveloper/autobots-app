import React from 'react';
import { Text, View } from 'react-native';

export interface JeenuAvatarProps {
  size?: 'sm' | 'md' | 'lg';
  isActive?: boolean;
  className?: string;
}

const SIZE_CONFIG = {
  sm: {
    diameter: 32,
    fontSize: 15
  },
  md: {
    diameter: 44,
    fontSize: 19
  },
  lg: {
    diameter: 64,
    fontSize: 28
  }
} as const;

export function JeenuAvatar({
  size = 'md',
  className = ''
}: JeenuAvatarProps): React.JSX.Element {
  const cfg = SIZE_CONFIG[size];

  return (
    <View
      style={{ width: cfg.diameter, height: cfg.diameter }}
      className={`items-center justify-center rounded-full bg-primary ${className}`}
    >
      <Text
        style={{ fontSize: cfg.fontSize, fontWeight: '700' }}
        className="text-white"
      >
        J
      </Text>
    </View>
  );
}
