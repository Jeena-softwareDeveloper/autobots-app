import {
  ChevronRight,
  IndianRupee,
  Megaphone,
  MessageSquare,
  Mic
} from 'lucide-react-native';
import React, { useEffect, useMemo, useState } from 'react';
import {
  Pressable,
  StyleSheet,
  Text,
  View,
  type LayoutChangeEvent
} from 'react-native';
import Animated, {
  Easing,
  useAnimatedProps,
  useSharedValue,
  withDelay,
  withRepeat,
  withTiming
} from 'react-native-reanimated';
import Svg, { Circle, Defs, Path, Pattern, Rect } from 'react-native-svg';
import { BOT_BRAND } from '../../config/brand';
import { COLORS } from '../../config/theme';
import { lightTap } from '../../native/haptics';
import type { OAuthProvider } from '../../types/tenant.types';

const HUB_HEIGHT = 236;
const CENTER_Y = 118;

const AnimatedSvgCircle = Animated.createAnimatedComponent(Circle);

interface CurveGeometry {
  d: string;
  p0x: number;
  p0y: number;
  c1x: number;
  c1y: number;
  c2x: number;
  c2y: number;
  p1x: number;
  p1y: number;
}

export interface JeenuConnectionHubProps {
  metaConnected: boolean;
  whatsappConnected: boolean;
  upiConnected: boolean;
  voiceReady?: boolean;
  onPressCenter: () => void;
  onPressNode: (target: 'META_ADS' | 'WHATSAPP_CLOUD' | 'VOICE_BILL' | 'UPI_VASOOL') => void;
  onPressFooterLink: (allConnected: boolean) => void;
  onConnectProvider?: (provider: OAuthProvider) => void;
}

function ActiveWirePulse({
  curve,
  delayMs
}: {
  curve: CurveGeometry;
  delayMs: number;
}): React.JSX.Element {
  const progress = useSharedValue(0);
  const { p0x, p0y, c1x, c1y, c2x, c2y, p1x, p1y } = curve;

  useEffect(() => {
    progress.value = withDelay(
      delayMs,
      withRepeat(
        withTiming(1, {
          duration: 2400,
          easing: Easing.inOut(Easing.ease)
        }),
        -1,
        false
      )
    );
  }, [delayMs, progress]);

  const animatedProps = useAnimatedProps(() => {
    const t = progress.value;
    const mt = 1 - t;
    const cx =
      mt * mt * mt * p0x +
      3 * mt * mt * t * c1x +
      3 * mt * t * t * c2x +
      t * t * t * p1x;
    const cy =
      mt * mt * mt * p0y +
      3 * mt * mt * t * c1y +
      3 * mt * t * t * c2y +
      t * t * t * p1y;
    return { cx, cy };
  });

  return <AnimatedSvgCircle animatedProps={animatedProps} r={3} fill={COLORS.primary} />;
}

interface SatelliteNodeProps {
  label: string;
  connected: boolean;
  statusText: string;
  icon: React.ReactNode;
  style: { left?: number; right?: number; top: number; width: number };
  onPress: () => void;
}

function SatelliteNode({
  label,
  connected,
  statusText,
  icon,
  style,
  onPress
}: SatelliteNodeProps): React.JSX.Element {
  return (
    <Pressable
      onPress={() => {
        lightTap();
        onPress();
      }}
      android_ripple={{ color: 'rgba(0, 0, 0, 0.06)' }}
      style={({ pressed }) => [
        {
          position: 'absolute',
          left: style.left,
          right: style.right,
          top: style.top,
          width: style.width,
          minHeight: 54
        },
        pressed ? { opacity: 0.78 } : undefined
      ]}
      className={`justify-center rounded-xl border bg-surface px-2.5 py-2 ${
        connected ? 'border-primary/35' : 'border-border'
      }`}
      accessibilityRole="button"
      accessibilityLabel={`${label}, ${statusText}`}
    >
      <View className="flex-row items-center justify-between">
        <View className="flex-1 flex-row items-center gap-1.5 pr-1">
          {icon}
          <Text
            numberOfLines={1}
            style={{ fontSize: 12.5, fontWeight: '600' }}
            className="flex-1 text-ink"
          >
            {label}
          </Text>
        </View>
        {connected ? (
          <View className="h-2 w-2 rounded-full bg-jeenu-live" />
        ) : null}
      </View>

      <Text
        numberOfLines={1}
        style={{ fontSize: 11, fontWeight: connected ? '500' : '400' }}
        className={`mt-1 ${connected ? 'text-primary' : 'text-muted'}`}
      >
        {statusText}
      </Text>
    </Pressable>
  );
}

export function JeenuConnectionHub({
  metaConnected,
  whatsappConnected,
  upiConnected,
  voiceReady = true,
  onPressCenter,
  onPressNode,
  onPressFooterLink
}: JeenuConnectionHubProps): React.JSX.Element {
  const [canvasWidth, setCanvasWidth] = useState(0);

  const handleLayout = (event: LayoutChangeEvent): void => {
    const nextWidth = Math.round(event.nativeEvent.layout.width);
    if (nextWidth > 0 && nextWidth !== canvasWidth) {
      setCanvasWidth(nextWidth);
    }
  };

  const activeCount =
    Number(metaConnected) +
    Number(whatsappConnected) +
    Number(voiceReady) +
    Number(upiConnected);
  const allConnected = activeCount === 4;

  const nodeWidth =
    canvasWidth > 0 ? Math.min(116, Math.max(96, Math.floor((canvasWidth - 116) / 2))) : 108;

  const curves = useMemo(() => {
    if (canvasWidth <= 0) {
      return null;
    }

    const cx = canvasWidth / 2;
    const cy = CENTER_Y;
    const leftAnchorX = 12 + nodeWidth / 2;
    const rightAnchorX = canvasWidth - 12 - nodeWidth / 2;
    const topAnchorY = 41;
    const bottomAnchorY = 191;

    const buildCurve = (
      x0: number,
      y0: number,
      ctrlOffsetX: number
    ): CurveGeometry => {
      const c1x = x0 + ctrlOffsetX;
      const c1y = y0;
      const c2x = cx - ctrlOffsetX;
      const c2y = cy;
      return {
        d: `M ${x0} ${y0} C ${c1x} ${c1y}, ${c2x} ${c2y}, ${cx} ${cy}`,
        p0x: x0,
        p0y: y0,
        c1x,
        c1y,
        c2x,
        c2y,
        p1x: cx,
        p1y: cy
      };
    };

    return {
      cx,
      cy,
      meta: buildCurve(leftAnchorX, topAnchorY, 44),
      whatsapp: buildCurve(rightAnchorX, topAnchorY, -44),
      voice: buildCurve(leftAnchorX, bottomAnchorY, 44),
      upi: buildCurve(rightAnchorX, bottomAnchorY, -44)
    };
  }, [canvasWidth, nodeWidth]);

  return (
    <View className="bg-surface">
      <View
        onLayout={handleLayout}
        style={{ height: HUB_HEIGHT }}
        className="relative w-full overflow-hidden bg-surface"
      >
        {canvasWidth > 0 && curves ? (
          <>
            <Svg
              width={canvasWidth}
              height={HUB_HEIGHT}
              style={StyleSheet.absoluteFill}
            >
              <Defs>
                <Pattern
                  id="blueprintDots"
                  width={18}
                  height={18}
                  patternUnits="userSpaceOnUse"
                >
                  <Circle cx={9} cy={9} r={1.2} fill="#E2E8F0" />
                </Pattern>
              </Defs>

              <Rect
                x={0}
                y={0}
                width={canvasWidth}
                height={HUB_HEIGHT}
                fill="url(#blueprintDots)"
              />

              <Path
                d={curves.meta.d}
                fill="none"
                stroke={metaConnected ? COLORS.primary : '#CBD5E1'}
                strokeWidth={1.5}
                strokeDasharray={metaConnected ? undefined : '4 4'}
              />
              <Path
                d={curves.whatsapp.d}
                fill="none"
                stroke={whatsappConnected ? COLORS.primary : '#CBD5E1'}
                strokeWidth={1.5}
                strokeDasharray={whatsappConnected ? undefined : '4 4'}
              />
              <Path
                d={curves.voice.d}
                fill="none"
                stroke={voiceReady ? COLORS.primary : '#CBD5E1'}
                strokeWidth={1.5}
                strokeDasharray={voiceReady ? undefined : '4 4'}
              />
              <Path
                d={curves.upi.d}
                fill="none"
                stroke={upiConnected ? COLORS.primary : '#CBD5E1'}
                strokeWidth={1.5}
                strokeDasharray={upiConnected ? undefined : '4 4'}
              />

              {metaConnected ? (
                <ActiveWirePulse curve={curves.meta} delayMs={0} />
              ) : null}
              {whatsappConnected ? (
                <ActiveWirePulse curve={curves.whatsapp} delayMs={600} />
              ) : null}
              {voiceReady ? (
                <ActiveWirePulse curve={curves.voice} delayMs={300} />
              ) : null}
              {upiConnected ? (
                <ActiveWirePulse curve={curves.upi} delayMs={900} />
              ) : null}
            </Svg>

            <SatelliteNode
              label="Meta Ads"
              connected={metaConnected}
              statusText={metaConnected ? 'Live' : 'Tap to connect'}
              icon={
                <Megaphone
                  size={14}
                  strokeWidth={1.75}
                  color={metaConnected ? COLORS.primary : COLORS.textMuted}
                />
              }
              style={{ left: 12, top: 14, width: nodeWidth }}
              onPress={() => onPressNode('META_ADS')}
            />

            <SatelliteNode
              label="WhatsApp"
              connected={whatsappConnected}
              statusText={whatsappConnected ? 'Live' : 'Tap to connect'}
              icon={
                <MessageSquare
                  size={14}
                  strokeWidth={1.75}
                  color={whatsappConnected ? COLORS.primary : COLORS.textMuted}
                />
              }
              style={{ right: 12, top: 14, width: nodeWidth }}
              onPress={() => onPressNode('WHATSAPP_CLOUD')}
            />

            <SatelliteNode
              label="Voice Bill"
              connected={voiceReady}
              statusText={voiceReady ? 'Ready' : 'Tap to setup'}
              icon={
                <Mic
                  size={14}
                  strokeWidth={1.75}
                  color={voiceReady ? COLORS.primary : COLORS.textMuted}
                />
              }
              style={{ left: 12, top: 164, width: nodeWidth }}
              onPress={() => onPressNode('VOICE_BILL')}
            />

            <SatelliteNode
              label="UPI Vasool"
              connected={upiConnected}
              statusText={upiConnected ? 'Live' : 'Tap to connect'}
              icon={
                <IndianRupee
                  size={14}
                  strokeWidth={1.75}
                  color={upiConnected ? COLORS.primary : COLORS.textMuted}
                />
              }
              style={{ right: 12, top: 164, width: nodeWidth }}
              onPress={() => onPressNode('UPI_VASOOL')}
            />

            <Pressable
              onPress={() => {
                lightTap();
                onPressCenter();
              }}
              style={({ pressed }) => [
                {
                  position: 'absolute',
                  left: curves.cx - 46,
                  top: curves.cy - 32,
                  width: 92,
                  alignItems: 'center'
                },
                pressed ? { opacity: 0.78 } : undefined
              ]}
              accessibilityRole="button"
              accessibilityLabel={`${BOT_BRAND.name} hub, ${activeCount} of 4 live`}
            >
              <View
                style={{
                  width: 64,
                  height: 64,
                  borderWidth: activeCount >= 1 ? 2 : 1,
                  borderColor: activeCount >= 1 ? COLORS.primary : COLORS.border
                }}
                className="items-center justify-center rounded-full bg-ink"
              >
                <Text
                  style={{ fontSize: 24, fontWeight: '700' }}
                  className="text-white"
                >
                  J
                </Text>
              </View>

              <View className="mt-1.5 items-center rounded-full border border-border bg-surface px-2.5 py-0.5">
                <Text
                  style={{ fontSize: 11.5, fontWeight: '600' }}
                  className="text-ink"
                >
                  {BOT_BRAND.name} ·{' '}
                  <Text className="text-primary">
                    {allConnected ? 'All live' : `${activeCount}/4 live`}
                  </Text>
                </Text>
              </View>
            </Pressable>
          </>
        ) : null}
      </View>

      <Pressable
        onPress={() => {
          lightTap();
          onPressFooterLink(allConnected);
        }}
        android_ripple={{ color: 'rgba(0, 0, 0, 0.06)' }}
        style={({ pressed }) => [
          {
            borderTopWidth: StyleSheet.hairlineWidth,
            borderTopColor: COLORS.border,
            borderBottomWidth: StyleSheet.hairlineWidth,
            borderBottomColor: COLORS.border
          },
          pressed ? { opacity: 0.72 } : undefined
        ]}
        className="min-h-[44px] flex-row items-center justify-between px-4 py-2.5"
        accessibilityRole="button"
      >
        <Text
          numberOfLines={1}
          style={{ fontSize: 12.5 }}
          className="flex-1 pr-2 text-secondary"
        >
          {allConnected
            ? `${BOT_BRAND.name} is running live across all channels`
            : `Connect WhatsApp & Meta Ads to put ${BOT_BRAND.name} on autopilot`}
        </Text>
        <View className="flex-row items-center">
          <Text
            style={{ fontSize: 12.5, fontWeight: '600' }}
            className="text-primary"
          >
            {allConnected ? 'Configure' : 'Setup'}
          </Text>
          <ChevronRight size={15} strokeWidth={1.75} color={COLORS.primary} />
        </View>
      </Pressable>
    </View>
  );
}
