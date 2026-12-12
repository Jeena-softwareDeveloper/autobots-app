import React from 'react';
import { StyleSheet, Text, View } from 'react-native';
import Svg, { Circle, G, Path } from 'react-native-svg';
import { useAssistantName } from '../../store/assistantNameStore';
import { useResponsiveScale } from '../../theme/responsive';
import { FONT_FAMILY } from '../../theme/typography';
import { useAppTheme } from '../../theme/useAppTheme';
import { DancingBot } from './DancingBot';

export interface ChatEmptyStateProps {
  ownerName?: string;
  businessName?: string;
  simpleMode?: boolean;
  disabled?: boolean;
  onPressVoiceBill?: () => void;
  onPressQuickPrompt?: (prompt: string) => void;
  /** Greeting only, sized to sit above the morning's first cards (e.g. the 9 AM briefing). */
  compact?: boolean;
  /** Empty home landing copy + mascot layout (colors follow app theme). */
  landing?: boolean;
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

export function ChatJWallpaper(_props?: { landing?: boolean }): React.JSX.Element {
  const { isDark } = useAppTheme();
  const ink = isDark ? 'rgba(255, 255, 255, 0.045)' : 'rgba(15, 23, 42, 0.055)';
  const accentInk = isDark ? 'rgba(56, 189, 248, 0.09)' : 'rgba(37, 99, 235, 0.07)';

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

export function ChatEmptyState({
  ownerName,
  compact = false,
  landing = false
}: ChatEmptyStateProps): React.JSX.Element {
  const { colors, isDark } = useAppTheme();
  const { rf } = useResponsiveScale();
  const assistantName = useAssistantName();

  const greeting = landing
    ? `Vanakkam! Naan unga AI Assistant. 👋`
    : ownerName
      ? `Vanakkam ${ownerName}!`
      : 'Vanakkam!';
  const subtitle = landing
    ? 'Innaikku enna start pannalam? Business briefing ready-aa irukku!'
    : 'Inniki enna pannalaam? Kelunga, naan paathukaren.';

  return (
    <View style={compact ? styles.compactContainer : styles.container}>
      {compact ? null : (
        <View style={landing ? styles.botStage : undefined}>
          {landing ? (
            <View
              style={[
                styles.botGlow,
                {
                  backgroundColor: isDark
                    ? 'rgba(34, 211, 238, 0.18)'
                    : 'rgba(37, 99, 235, 0.12)'
                }
              ]}
            />
          ) : null}
          <DancingBot height={landing ? 200 : 220} width={landing ? 240 : 260} />
        </View>
      )}
      <Text
        style={[styles.greeting, { fontSize: rf(landing ? 18 : 20), color: colors.textPrimary }]}
      >
        {greeting}
      </Text>
      <Text
        style={[styles.subtitle, { fontSize: rf(13.5), color: colors.textSecondary }]}
      >
        {subtitle}
      </Text>
      {landing && !compact ? (
        <Text
          style={[
            styles.assistantHint,
            { fontSize: rf(11.5), color: colors.accentGreen }
          ]}
        >
          {assistantName} is online · Tamil & English
        </Text>
      ) : null}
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
    paddingHorizontal: 16,
    paddingBottom: 20,
    paddingTop: 8
  },
  compactContainer: {
    alignItems: 'center',
    paddingTop: 12,
    paddingBottom: 16
  },
  botStage: {
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 4
  },
  botGlow: {
    position: 'absolute',
    bottom: 18,
    width: 150,
    height: 28,
    borderRadius: 999
  },
  greeting: {
    marginTop: 4,
    fontFamily: FONT_FAMILY.bold,
    textAlign: 'center',
    paddingHorizontal: 20
  },
  subtitle: {
    marginTop: 6,
    paddingHorizontal: 28,
    fontFamily: FONT_FAMILY.medium,
    textAlign: 'center',
    lineHeight: 20
  },
  assistantHint: {
    marginTop: 8,
    fontFamily: FONT_FAMILY.semibold,
    textAlign: 'center'
  }
});
