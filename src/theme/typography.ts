import type { TextStyle } from 'react-native';
import { rf } from './responsive';

export const FONT_FAMILY = {
  regular: 'Inter_400Regular',
  medium: 'Inter_500Medium',
  semibold: 'Inter_600SemiBold',
  bold: 'Inter_700Bold'
} as const;

export interface TypographyPreset extends TextStyle {
  fontSize: number;
  lineHeight: number;
  fontFamily: string;
}

export function createTypographyScale(
  scaleFn: (size: number) => number = rf
): Record<'h1' | 'h2' | 'body' | 'label' | 'caption' | 'micro', TypographyPreset> {
  return {
    h1: {
      fontSize: scaleFn(20),
      lineHeight: scaleFn(26),
      fontFamily: FONT_FAMILY.bold,
      letterSpacing: -0.2
    },
    h2: {
      fontSize: scaleFn(16),
      lineHeight: scaleFn(22),
      fontFamily: FONT_FAMILY.bold,
      letterSpacing: -0.2
    },
    body: {
      fontSize: scaleFn(14.5),
      lineHeight: scaleFn(21),
      fontFamily: FONT_FAMILY.regular
    },
    label: {
      fontSize: scaleFn(13),
      lineHeight: scaleFn(18),
      fontFamily: FONT_FAMILY.semibold
    },
    caption: {
      fontSize: scaleFn(12),
      lineHeight: scaleFn(16),
      fontFamily: FONT_FAMILY.medium
    },
    micro: {
      fontSize: scaleFn(11),
      lineHeight: scaleFn(15),
      fontFamily: FONT_FAMILY.semibold
    }
  };
}

export const TYPOGRAPHY = createTypographyScale();
