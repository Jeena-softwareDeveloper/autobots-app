import { IndianRupee, Megaphone, PhoneCall } from 'lucide-react-native';
import React, { useEffect, useMemo } from 'react';
import { Dimensions, StyleSheet, Text, View } from 'react-native';
import Animated, {
  Easing,
  interpolate,
  type SharedValue,
  useAnimatedStyle,
  useSharedValue,
  withDelay,
  withRepeat,
  withSequence,
  withTiming
} from 'react-native-reanimated';
import Svg, { Circle, Defs, Line, Path, Pattern, Rect } from 'react-native-svg';
import { useAppTheme } from '../../theme/useAppTheme';

const HUB_WIDTH = Dimensions.get('window').width - 36;
const HUB_HEIGHT = 248;

interface Point {
  x: number;
  y: number;
}

function WhatsAppBubbleIcon({ color }: { color: string }): React.JSX.Element {
  return (
    <Svg width={24} height={24} viewBox="0 0 24 24" fill="none">
      <Path
        d="M12 2.5C6.75 2.5 2.5 6.62 2.5 11.7c0 1.85.56 3.57 1.53 5.02L3 21.2l4.66-1.22c1.35.74 2.86 1.14 4.34 1.14 5.25 0 9.5-4.12 9.5-9.42S17.25 2.5 12 2.5Z"
        stroke={color}
        strokeWidth={2}
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <Path
        d="M8.5 11.5h.01M12 11.5h.01M15.5 11.5h.01"
        stroke={color}
        strokeWidth={2.4}
        strokeLinecap="round"
      />
    </Svg>
  );
}

function TravelingDot({
  progress,
  from,
  to,
  color
}: {
  progress: SharedValue<number>;
  from: Point;
  to: Point;
  color: string;
}): React.JSX.Element {
  const animatedStyle = useAnimatedStyle(() => {
    const translateX = interpolate(progress.value, [0, 1], [from.x - 4, to.x - 4]);
    const translateY = interpolate(progress.value, [0, 1], [from.y - 4, to.y - 4]);
    const opacity = interpolate(progress.value, [0, 0.12, 0.88, 1], [0, 1, 1, 0]);
    return {
      opacity,
      transform: [{ translateX }, { translateY }]
    };
  });

  return (
    <Animated.View
      pointerEvents="none"
      style={[
        styles.travelDot,
        { backgroundColor: color },
        animatedStyle
      ]}
    />
  );
}

export function AuthHubIllustration(): React.JSX.Element {
  const { isDark, colors } = useAppTheme();

  const dot1 = useSharedValue(0);
  const dot2 = useSharedValue(0);
  const dot3 = useSharedValue(0);
  const dot4 = useSharedValue(0);
  const orbitAngle = useSharedValue(0);
  const pulseScale = useSharedValue(1);

  useEffect(() => {
    const startTravel = (sv: SharedValue<number>, delayMs: number, durationMs: number) => {
      sv.value = withDelay(
        delayMs,
        withRepeat(
          withTiming(1, {
            duration: durationMs,
            easing: Easing.inOut(Easing.quad)
          }),
          -1,
          false
        )
      );
    };

    startTravel(dot1, 0, 2100);
    startTravel(dot2, 500, 2200);
    startTravel(dot3, 1000, 2100);
    startTravel(dot4, 1500, 2200);

    orbitAngle.value = withRepeat(
      withTiming(360, {
        duration: 14000,
        easing: Easing.linear
      }),
      -1,
      false
    );

    pulseScale.value = withRepeat(
      withSequence(
        withTiming(1.25, { duration: 1000, easing: Easing.inOut(Easing.ease) }),
        withTiming(1, { duration: 1000, easing: Easing.inOut(Easing.ease) })
      ),
      -1,
      false
    );
  }, [dot1, dot2, dot3, dot4, orbitAngle, pulseScale]);

  const orbitStyle = useAnimatedStyle(() => ({
    transform: [{ rotate: `${orbitAngle.value}deg` }]
  }));

  const pulseStyle = useAnimatedStyle(() => ({
    transform: [{ scale: pulseScale.value }]
  }));

  const centerX = HUB_WIDTH / 2;
  const centerY = HUB_HEIGHT / 2;

  const corners = useMemo(
    () => ({
      wa: { x: 54, y: 44 },
      calls: { x: HUB_WIDTH - 54, y: 44 },
      upi: { x: 54, y: HUB_HEIGHT - 44 },
      meta: { x: HUB_WIDTH - 54, y: HUB_HEIGHT - 44 }
    }),
    []
  );

  const labelPillBg = isDark ? colors.elevated : '#FFFFFF';
  const labelTextColor = isDark ? colors.textPrimary : '#1E293B';

  return (
    <View style={styles.container}>
      <Svg width={HUB_WIDTH} height={HUB_HEIGHT} style={StyleSheet.absoluteFill}>
        <Defs>
          <Pattern id="jeenoraDotGrid" width="16" height="16" patternUnits="userSpaceOnUse">
            <Circle
              cx="2"
              cy="2"
              r="1.1"
              fill={isDark ? 'rgba(148,163,184,0.22)' : 'rgba(203,213,225,0.42)'}
            />
          </Pattern>
        </Defs>

        <Rect x="0" y="0" width={HUB_WIDTH} height={HUB_HEIGHT} fill="url(#jeenoraDotGrid)" />

        <Circle
          cx={centerX}
          cy={centerY}
          r="92"
          stroke={isDark ? 'rgba(148,163,184,0.22)' : 'rgba(203,213,225,0.72)'}
          strokeWidth="1.2"
          strokeDasharray="4 6"
          fill={isDark ? 'rgba(0,82,204,0.05)' : 'rgba(239,246,255,0.42)'}
        />

        <Circle
          cx={centerX}
          cy={centerY}
          r="58"
          stroke={isDark ? 'rgba(96,165,250,0.35)' : 'rgba(147,197,253,0.82)'}
          strokeWidth="1.4"
          strokeDasharray="4 6"
          fill="none"
        />

        <Line
          x1={corners.wa.x}
          y1={corners.wa.y}
          x2={centerX}
          y2={centerY}
          stroke="#16A34A"
          strokeWidth="1.8"
          strokeDasharray="5 5"
        />
        <Line
          x1={corners.calls.x}
          y1={corners.calls.y}
          x2={centerX}
          y2={centerY}
          stroke="#2563EB"
          strokeWidth="1.8"
          strokeDasharray="5 5"
        />
        <Line
          x1={corners.upi.x}
          y1={corners.upi.y}
          x2={centerX}
          y2={centerY}
          stroke="#C2410C"
          strokeWidth="1.8"
          strokeDasharray="5 5"
        />
        <Line
          x1={corners.meta.x}
          y1={corners.meta.y}
          x2={centerX}
          y2={centerY}
          stroke="#2563EB"
          strokeWidth="1.8"
          strokeDasharray="5 5"
        />
      </Svg>

      <Animated.View pointerEvents="none" style={[styles.orbitContainer, orbitStyle]}>
        <View style={[styles.orbitDot, styles.orbitDotTop]} />
        <View style={[styles.orbitDot, styles.orbitDotBottom]} />
      </Animated.View>

      <TravelingDot progress={dot1} from={corners.wa} to={{ x: centerX, y: centerY }} color="#16A34A" />
      <TravelingDot progress={dot2} from={corners.calls} to={{ x: centerX, y: centerY }} color="#2563EB" />
      <TravelingDot progress={dot3} from={corners.upi} to={{ x: centerX, y: centerY }} color="#C2410C" />
      <TravelingDot progress={dot4} from={corners.meta} to={{ x: centerX, y: centerY }} color="#2563EB" />

      <View style={[styles.cornerNode, styles.topLeft]}>
        <View style={styles.badgeRelative}>
          <View
            style={[
              styles.nodeTile,
              { backgroundColor: isDark ? '#14532D' : '#BBF7D0' }
            ]}
          >
            <WhatsAppBubbleIcon color={isDark ? '#86EFAC' : '#15803D'} />
          </View>
          <Animated.View style={[styles.waPulseDot, pulseStyle]} />
        </View>
        <View style={[styles.labelPill, { backgroundColor: labelPillBg }]}>
          <Text style={[styles.labelText, { color: labelTextColor }]}>WhatsApp</Text>
        </View>
      </View>

      <View style={[styles.cornerNode, styles.topRight]}>
        <View
          style={[
            styles.nodeTile,
            { backgroundColor: isDark ? '#1E3A8A' : '#EFF6FF' }
          ]}
        >
          <PhoneCall size={23} strokeWidth={2} color={isDark ? '#93C5FD' : '#2563EB'} />
        </View>
        <View style={[styles.labelPill, { backgroundColor: labelPillBg }]}>
          <Text style={[styles.labelText, { color: labelTextColor }]}>Calls</Text>
        </View>
      </View>

      <View style={[styles.cornerNode, styles.bottomLeft]}>
        <View
          style={[
            styles.nodeTile,
            { backgroundColor: isDark ? '#7C2D12' : '#FFEDD5' }
          ]}
        >
          <View
            style={[
              styles.upiCircle,
              { borderColor: isDark ? '#FDBA74' : '#9A3412' }
            ]}
          >
            <IndianRupee size={16} strokeWidth={2.2} color={isDark ? '#FDBA74' : '#9A3412'} />
          </View>
        </View>
        <View style={[styles.labelPill, { backgroundColor: labelPillBg }]}>
          <Text style={[styles.labelText, { color: labelTextColor }]}>UPI Pay</Text>
        </View>
      </View>

      <View style={[styles.cornerNode, styles.bottomRight]}>
        <View
          style={[
            styles.nodeTile,
            { backgroundColor: isDark ? '#1E3A8A' : '#EFF6FF' }
          ]}
        >
          <Megaphone size={23} strokeWidth={2} color={isDark ? '#93C5FD' : '#2563EB'} />
        </View>
        <View style={[styles.labelPill, { backgroundColor: labelPillBg }]}>
          <Text style={[styles.labelText, { color: labelTextColor }]}>Meta Leads</Text>
        </View>
      </View>

      <View
        style={[
          styles.centerHubPill,
          {
            backgroundColor: isDark ? colors.elevated : '#FFFFFF',
            borderColor: isDark ? colors.border : '#F1F5F9'
          }
        ]}
      >
        <View style={styles.brandRow}>
          <Text style={styles.brandJeen}>TEST</Text>
          <Text style={styles.brandO}>I</Text>
          <Text style={styles.brandRa}>NG</Text>
          <Text
            style={[
              styles.brandAi,
              { color: isDark ? colors.textPrimary : '#0F172A' }
            ]}
          >
            {' AI'}
          </Text>
        </View>

        <View style={styles.statusPill}>
          <Animated.View style={[styles.statusDot, pulseStyle]} />
          <Text style={styles.statusText}>24/7</Text>
        </View>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    width: HUB_WIDTH,
    height: HUB_HEIGHT,
    position: 'relative',
    alignItems: 'center',
    justifyContent: 'center',
    overflow: 'hidden'
  },
  travelDot: {
    position: 'absolute',
    left: 0,
    top: 0,
    width: 8,
    height: 8,
    borderRadius: 4
  },
  orbitContainer: {
    position: 'absolute',
    width: 116,
    height: 116
  },
  orbitDot: {
    position: 'absolute',
    left: 54,
    width: 8,
    height: 8,
    borderRadius: 4
  },
  orbitDotTop: {
    top: -4,
    backgroundColor: '#2563EB'
  },
  orbitDotBottom: {
    bottom: -4,
    backgroundColor: '#16A34A'
  },
  cornerNode: {
    position: 'absolute',
    alignItems: 'center'
  },
  topLeft: {
    left: 24,
    top: 14
  },
  topRight: {
    right: 24,
    top: 14
  },
  bottomLeft: {
    left: 24,
    bottom: 10
  },
  bottomRight: {
    right: 24,
    bottom: 10
  },
  badgeRelative: {
    position: 'relative'
  },
  nodeTile: {
    width: 56,
    height: 56,
    borderRadius: 16,
    alignItems: 'center',
    justifyContent: 'center'
  },
  waPulseDot: {
    position: 'absolute',
    right: -4,
    top: -4,
    width: 11,
    height: 11,
    borderRadius: 5.5,
    backgroundColor: '#16A34A',
    borderWidth: 2,
    borderColor: '#FFFFFF'
  },
  upiCircle: {
    width: 28,
    height: 28,
    borderRadius: 14,
    borderWidth: 1.8,
    alignItems: 'center',
    justifyContent: 'center'
  },
  labelPill: {
    marginTop: 6,
    borderRadius: 999,
    paddingHorizontal: 10,
    paddingVertical: 2,
    shadowColor: '#0F172A',
    shadowOpacity: 0.06,
    shadowRadius: 4,
    elevation: 2
  },
  labelText: {
    fontSize: 11,
    fontWeight: '600'
  },
  centerHubPill: {
    borderRadius: 28,
    paddingHorizontal: 22,
    paddingVertical: 14,
    alignItems: 'center',
    borderWidth: 1,
    shadowColor: '#0F172A',
    shadowOpacity: 0.1,
    shadowRadius: 14,
    shadowOffset: { width: 0, height: 6 },
    elevation: 6
  },
  brandRow: {
    flexDirection: 'row',
    alignItems: 'baseline'
  },
  brandJeen: {
    fontSize: 16,
    fontWeight: '800',
    color: '#2563EB'
  },
  brandO: {
    fontSize: 16,
    fontWeight: '800',
    color: '#16A34A'
  },
  brandRa: {
    fontSize: 16,
    fontWeight: '800',
    color: '#EA580C'
  },
  brandAi: {
    fontSize: 15,
    fontWeight: '700'
  },
  statusPill: {
    marginTop: 6,
    backgroundColor: '#DCFCE7',
    borderRadius: 999,
    paddingHorizontal: 10,
    paddingVertical: 3,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6
  },
  statusDot: {
    width: 6,
    height: 6,
    borderRadius: 3,
    backgroundColor: '#16A34A'
  },
  statusText: {
    fontSize: 11,
    fontWeight: '700',
    color: '#15803D'
  }
});
