import React from 'react';
import { Image, View } from 'react-native';
import botAvatar from '../../assets/images/jeenu_bot_avatar.png';

export interface JeenuAvatarProps {
  size?: 'sm' | 'md' | 'lg';
  isActive?: boolean;
  className?: string;
}

const SIZE_CONFIG = {
  sm: { diameter: 32 },
  md: { diameter: 44 },
  lg: { diameter: 64 }
} as const;

export function JeenuAvatar({
  size = 'md',
  className = ''
}: JeenuAvatarProps): React.JSX.Element {
  const { diameter } = SIZE_CONFIG[size];

  return (
    <View
      style={{ width: diameter, height: diameter, backgroundColor: '#18181B' }}
      className={`overflow-hidden rounded-full ${className}`}
    >
      <Image
        source={botAvatar}
        style={{ width: diameter, height: diameter }}
        resizeMode="cover"
        accessibilityLabel="Jeenu"
      />
    </View>
  );
}
