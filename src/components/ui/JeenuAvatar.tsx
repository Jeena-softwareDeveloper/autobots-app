import React, { useEffect, useState } from 'react';
import { AccessibilityInfo, View } from 'react-native';
import Animated, {
  cancelAnimation,
  Easing,
  useAnimatedStyle,
  useSharedValue,
  withDelay,
  withRepeat,
  withSequence,
  withTiming
} from 'react-native-reanimated';
import avatarBody from '../../assets/images/jeenu_avatar_body.png';
import avatarEyes from '../../assets/images/jeenu_avatar_eyes.png';
import { useAssistantName } from '../../store/assistantNameStore';

export interface JeenuAvatarProps {
  size?: 'xs' | 'sm' | 'md' | 'lg';
  isActive?: boolean;
  className?: string;
}

const SIZE_CONFIG = {
  xs: { diameter: 22 },
  sm: { diameter: 32 },
  md: { diameter: 44 },
  lg: { diameter: 64 }
} as const;

/** Eye centre measured on the 192px avatar source. */
const EYE_ORIGIN = '50% 49%';

export function JeenuAvatar({
  size = 'md',
  className = ''
}: JeenuAvatarProps): React.JSX.Element {
  const { diameter } = SIZE_CONFIG[size];
  const assistantName = useAssistantName();
  const blink = useSharedValue(1);
  const [reduceMotion, setReduceMotion] = useState(false);

  useEffect(() => {
    void AccessibilityInfo.isReduceMotionEnabled().then(setReduceMotion).catch(() => undefined);
  }, []);

  useEffect(() => {
    if (reduceMotion) {
      blink.value = 1;
      return;
    }
    const close = () => withTiming(0.08, { duration: 70, easing: Easing.in(Easing.quad) });
    const open = () => withTiming(1, { duration: 120, easing: Easing.out(Easing.quad) });
    // Random start so several avatars on screen never blink in unison.
    const offset = 400 + Math.floor(Math.random() * 2600);
    blink.value = withDelay(
      offset,
      withRepeat(
        withSequence(close(), open(), withDelay(2600, close()), open(), withDelay(110, close()), open(), withDelay(3200, withTiming(1, { duration: 1 }))),
        -1,
        false
      )
    );
    return () => cancelAnimation(blink);
  }, [blink, reduceMotion]);

  const eyesStyle = useAnimatedStyle(() => ({ transform: [{ scaleY: blink.value }] }));

  return (
    <View
      style={{ width: diameter, height: diameter, backgroundColor: '#18181B' }}
      className={`overflow-hidden rounded-full ${className}`}
      accessible
      accessibilityLabel={assistantName}
    >
      <Animated.Image source={avatarBody} style={{ position: 'absolute', width: diameter, height: diameter }} resizeMode="cover" />
      <Animated.Image
        source={avatarEyes}
        style={[{ position: 'absolute', width: diameter, height: diameter, transformOrigin: EYE_ORIGIN }, eyesStyle]}
        resizeMode="cover"
      />
    </View>
  );
}
