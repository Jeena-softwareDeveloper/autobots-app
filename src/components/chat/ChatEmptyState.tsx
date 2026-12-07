import React from 'react';
import { StyleSheet, View } from 'react-native';
import Svg, { Circle, G, Path } from 'react-native-svg';
import { useAppTheme } from '../../theme/useAppTheme';

export interface ChatEmptyStateProps {
  ownerName?: string;
  businessName?: string;
  simpleMode?: boolean;
  disabled?: boolean;
  onPressVoiceBill?: () => void;
  onPressQuickPrompt?: (prompt: string) => void;
}

const TILE_POSITIONS: ReadonlyArray<{
  x: number;
  y: number;
  rotate: number;
  scale: number;
  accent?: 'dot' | 'spark';
}> = [
  { x: 26, y: 36, rotate: -18, scale: 0.9, accent: 'dot' },
  { x: 118, y: 24, rotate: 14, scale: 0.8 },
  { x: 214, y: 42, rotate: -12, scale: 0.95, accent: 'spark' },
  { x: 306, y: 28, rotate: 20, scale: 0.82 },
  { x: 68, y: 118, rotate: 16, scale: 0.86 },
  { x: 166, y: 108, rotate: -22, scale: 0.92, accent: 'dot' },
  { x: 264, y: 122, rotate: 12, scale: 0.84 },
  { x: 342, y: 104, rotate: -14, scale: 0.78 },
  { x: 22, y: 204, rotate: 18, scale: 0.88, accent: 'spark' },
  { x: 120, y: 196, rotate: -15, scale: 0.85 },
  { x: 218, y: 208, rotate: 22, scale: 0.9, accent: 'dot' },
  { x: 310, y: 192, rotate: -16, scale: 0.82 },
  { x: 70, y: 288, rotate: -20, scale: 0.92 },
  { x: 170, y: 278, rotate: 14, scale: 0.8, accent: 'spark' },
  { x: 268, y: 292, rotate: -14, scale: 0.88 },
  { x: 344, y: 274, rotate: 18, scale: 0.76 },
  { x: 28, y: 376, rotate: 12, scale: 0.84 },
  { x: 122, y: 364, rotate: -18, scale: 0.92, accent: 'dot' },
  { x: 220, y: 378, rotate: 16, scale: 0.84 },
  { x: 312, y: 360, rotate: -20, scale: 0.9, accent: 'spark' },
  { x: 72, y: 458, rotate: 18, scale: 0.86 },
  { x: 172, y: 448, rotate: -14, scale: 0.92 },
  { x: 266, y: 462, rotate: 20, scale: 0.82, accent: 'dot' },
  { x: 344, y: 444, rotate: -16, scale: 0.78 },
  { x: 24, y: 544, rotate: -16, scale: 0.9, accent: 'spark' },
  { x: 118, y: 534, rotate: 15, scale: 0.84 },
  { x: 216, y: 548, rotate: -22, scale: 0.92 },
  { x: 308, y: 532, rotate: 14, scale: 0.84, accent: 'dot' },
  { x: 70, y: 632, rotate: 12, scale: 0.86 },
  { x: 168, y: 622, rotate: -18, scale: 0.9, accent: 'spark' },
  { x: 266, y: 636, rotate: 18, scale: 0.82 },
  { x: 342, y: 618, rotate: -14, scale: 0.78 }
];

export function ChatJWallpaper(): React.JSX.Element {
  const { isDark } = useAppTheme();
  const ink = isDark ? 'rgba(255, 255, 255, 0.055)' : 'rgba(15, 23, 42, 0.055)';
  const accentInk = isDark ? 'rgba(96, 165, 250, 0.08)' : 'rgba(37, 99, 235, 0.07)';

  return (
    <View pointerEvents="none" style={styles.wallpaperWrap}>
      <Svg
        width="100%"
        height="100%"
        viewBox="0 0 360 680"
        preserveAspectRatio="xMidYMid slice"
      >
        {TILE_POSITIONS.map((tile, idx) => (
          <G
            key={idx}
            transform={`translate(${tile.x}, ${tile.y}) rotate(${tile.rotate}) scale(${tile.scale})`}
          >
            <Path
              d="M4 2 H16 M11 2 V14.5 C11 18.2 8.2 21 4.5 21 C1.8 21 0 19.3 0 16.8"
              stroke={ink}
              strokeWidth={2.3}
              strokeLinecap="round"
              strokeLinejoin="round"
              fill="none"
            />
            {tile.accent === 'dot' ? (
              <Circle cx={22} cy={18} r={2} fill={accentInk} />
            ) : tile.accent === 'spark' ? (
              <Path
                d="M22 4 L23.4 7.6 L27 9 L23.4 10.4 L22 14 L20.6 10.4 L17 9 L20.6 7.6 Z"
                fill={accentInk}
              />
            ) : null}
          </G>
        ))}
      </Svg>
    </View>
  );
}

export function ChatEmptyState(_props: ChatEmptyStateProps): React.JSX.Element {
  const { isDark } = useAppTheme();
  const badgeBg = isDark ? 'rgba(39, 39, 42, 0.42)' : 'rgba(226, 232, 240, 0.55)';
  const jColor = isDark ? '#52525B' : '#94A3B8';

  return (
    <View style={styles.container}>
      <View
        style={[
          styles.centerBadge,
          { backgroundColor: badgeBg, borderColor: isDark ? '#27272A' : '#E2E8F0' }
        ]}
      >
        <Svg width={34} height={34} viewBox="0 0 32 32" fill="none">
          <Path
            d="M10 6 H23 M18 6 V19.5 C18 24.2 14.4 27 9.8 27 C6.6 27 4.5 25 4.5 22"
            stroke={jColor}
            strokeWidth={3.4}
            strokeLinecap="round"
            strokeLinejoin="round"
          />
          <Circle cx={24.5} cy={23.5} r={2.2} fill={isDark ? '#3B82F6' : '#2563EB'} />
        </Svg>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  wallpaperWrap: {
    position: 'absolute',
    top: 0,
    right: 0,
    bottom: 0,
    left: 0
  },
  container: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingBottom: 28
  },
  centerBadge: {
    width: 68,
    height: 68,
    borderRadius: 34,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center'
  }
});
