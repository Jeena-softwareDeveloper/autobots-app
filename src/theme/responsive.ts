import { rem } from 'nativewind';
import { Dimensions, PixelRatio, useWindowDimensions } from 'react-native';

const BASE_WIDTH_DP = 375;
const BASE_REM_PX = 15.5;

function clamp(value: number, min: number, max: number): number {
  return Math.min(Math.max(value, min), max);
}

export interface ResponsiveMetrics {
  width: number;
  height: number;
  fontScale: number;
  widthScale: number;
  effectiveScale: number;
}

export function getResponsiveMetrics(
  widthOverride?: number,
  heightOverride?: number,
  fontScaleOverride?: number
): ResponsiveMetrics {
  const windowDims = Dimensions.get('window');
  const rawWidth = widthOverride ?? windowDims.width;
  const rawHeight = heightOverride ?? windowDims.height;
  const clampedWidth = Math.min(rawWidth, 460);
  const rawFontScale = fontScaleOverride ?? PixelRatio.getFontScale();
  const safeDeviceFontScale = Math.max(rawFontScale, 0.7);
  const widthScale = clamp(1 + (clampedWidth / BASE_WIDTH_DP - 1) * 0.45, 0.94, 1.1);
  const targetRenderedMultiplier = clamp(safeDeviceFontScale, 1.0, 1.32);
  const effectiveScale = widthScale * (targetRenderedMultiplier / safeDeviceFontScale);

  return {
    width: rawWidth,
    height: rawHeight,
    fontScale: safeDeviceFontScale,
    widthScale,
    effectiveScale
  };
}

export function rf(baseSize: number, metrics?: ResponsiveMetrics): number {
  const active = metrics ?? getResponsiveMetrics();
  return Math.round(PixelRatio.roundToNearestPixel(baseSize * active.effectiveScale));
}

export function rs(baseSize: number, metrics?: ResponsiveMetrics): number {
  const active = metrics ?? getResponsiveMetrics();
  return Math.round(PixelRatio.roundToNearestPixel(baseSize * active.widthScale));
}

export function computeNormalizedRem(): number {
  const active = getResponsiveMetrics();
  return Number((BASE_REM_PX * active.effectiveScale).toFixed(2));
}

let lastSyncedRem: number | null = null;

export function syncResponsiveRem(): number {
  const nextRem = computeNormalizedRem();
  if (lastSyncedRem !== nextRem) {
    lastSyncedRem = nextRem;
    rem.set(nextRem);
  }
  return nextRem;
}

export function useResponsiveScale(): {
  metrics: ResponsiveMetrics;
  rf: (baseSize: number) => number;
  rs: (baseSize: number) => number;
} {
  const { width, height, fontScale } = useWindowDimensions();
  const metrics = getResponsiveMetrics(width, height, fontScale);
  return {
    metrics,
    rf: (baseSize: number) => rf(baseSize, metrics),
    rs: (baseSize: number) => rs(baseSize, metrics)
  };
}
