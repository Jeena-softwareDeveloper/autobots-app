import { CheckCircle2, IndianRupee, MessageCircle, TrendingUp, Users } from 'lucide-react-native';
import React, { useEffect, useRef, useState } from 'react';
import {
  AccessibilityInfo,
  Animated as RNAnimated,
  Easing as RNEasing,
  Platform,
  StyleSheet,
  Text,
  View
} from 'react-native';
import Animated, {
  Easing,
  Extrapolation,
  interpolate,
  type SharedValue,
  useAnimatedStyle,
  useSharedValue,
  withDelay,
  withRepeat,
  withSequence,
  withTiming
} from 'react-native-reanimated';
import botBody from '../../assets/images/jeenu_bot_hd_body.png';
import botEyes from '../../assets/images/jeenu_bot_hd_eyes.png';
import botLegLeft from '../../assets/images/jeenu_bot_hd_leg_left.png';
import botLegRight from '../../assets/images/jeenu_bot_hd_leg_right.png';
import { useAssistantName } from '../../store/assistantNameStore';
import { useResponsiveScale } from '../../theme/responsive';
import { LIGHT_COLORS } from '../../theme/themePalette';
import { FONT_FAMILY } from '../../theme/typography';
import { useAppTheme } from '../../theme/useAppTheme';

/** Match `expo.splash` / `expo.splash.dark` in app.json so the native splash hands over without a flash. */
export const JEENU_SPLASH_BG_LIGHT = LIGHT_COLORS.canvas;
export const JEENU_SPLASH_BG_DARK = '#090D16';
/** @deprecated Prefer JEENU_SPLASH_BG_DARK / light — kept for older imports. */
export const JEENU_SPLASH_BG = JEENU_SPLASH_BG_DARK;

const FADE_OUT_MS = 380;
/**
 * The bot is four stacked 720px layers cut from `jeenu_bot_hd.png` (same canvas, transparent
 * elsewhere): legs behind the body so a lifted thigh tucks under the hips, eyes on top to blink.
 */
const BOT_SIZE = 186;
const LEG_LIFT = 13;
const STEP_RATE = 13;
const STAGE_W = 320;
const STAGE_H = 262;
const BOT_TOP = 40;
const ITEM_SIZE = 38;
/** Where the money sack sits inside the bot image, as a fraction of BOT_SIZE from its centre / top. */
const BAG_DX = 0.2 * BOT_SIZE;
const BAG_Y = BOT_TOP + 0.68 * BOT_SIZE;

/**
 * Story timeline (ms): walk in → collect payment → walk right → collect lead → turn back to the
 * centre → hop to grab the chat → everything bursts out of the sack as result chips.
 */
const T = {
  enterEnd: 750,
  collectA: 750,
  walkB: 1000,
  collectB: 1750,
  walkC: 2000,
  collectC: 2450,
  show: 2780
} as const;
const COLLECT_MS = 300;
const START_X = -300;
const ITEM_A_X = -88;
const ITEM_B_X = 88;

const ITEMS = [
  { key: 'pay', botX: ITEM_A_X, left: STAGE_W / 2 + ITEM_A_X - ITEM_SIZE / 2 - 34, top: 176, at: T.collectA },
  { key: 'lead', botX: ITEM_B_X, left: STAGE_W / 2 + ITEM_B_X - ITEM_SIZE / 2 + 34, top: 176, at: T.collectB },
  { key: 'chat', botX: 0, left: STAGE_W / 2 - ITEM_SIZE / 2, top: 0, at: T.collectC }
] as const;

const CHIP_W = 116;
const CHIPS = [
  { left: -16, top: 96 },
  { left: STAGE_W - CHIP_W + 16, top: 140 },
  { left: STAGE_W - CHIP_W - 6, top: 8 }
] as const;

export interface JeenuSplashProps {
  /** When true the splash fades out, then calls `onFinish`. */
  ready: boolean;
  statusText?: string;
  onLayout?: () => void;
  onFinish?: () => void;
}

function botXAt(t: number): number {
  'worklet';
  return interpolate(
    t,
    [0, T.enterEnd, T.walkB, T.collectB, T.walkC, T.collectC],
    [START_X, ITEM_A_X, ITEM_A_X, ITEM_B_X, ITEM_B_X, 0],
    Extrapolation.CLAMP
  );
}

function isWalking(t: number): boolean {
  'worklet';
  return t < T.enterEnd || (t > T.walkB && t < T.collectB) || (t > T.walkC && t < T.collectC);
}

/** Alternating steps: each leg lifts on its half of the stride and tucks up during the jump. */
function useLegStyle(clock: SharedValue<number>, side: 1 | -1) {
  return useAnimatedStyle(() => {
    const t = clock.value;
    const phase = Math.sin(botXAt(t) / STEP_RATE) * side;
    const step = isWalking(t) ? Math.max(0, phase) : 0;
    const tuck = Math.sin(interpolate(t, [T.collectC - 60, T.collectC + 300], [0, Math.PI], Extrapolation.CLAMP));
    const lift = Math.max(step, tuck * 0.7);
    return {
      transform: [{ translateY: -lift * LEG_LIFT }, { rotate: `${side * lift * 7}deg` }]
    };
  });
}

function useItemStyle(clock: SharedValue<number>, idle: SharedValue<number>, index: number) {
  const item = ITEMS[index]!;
  const dx = STAGE_W / 2 + item.botX + BAG_DX - (item.left + ITEM_SIZE / 2);
  const dy = BAG_Y - (item.top + ITEM_SIZE / 2);
  return useAnimatedStyle(() => {
    const appear = interpolate(clock.value, [index * 120, index * 120 + 300], [0, 1], Extrapolation.CLAMP);
    const p = interpolate(clock.value, [item.at, item.at + COLLECT_MS], [0, 1], Extrapolation.CLAMP);
    const eased = p * p;
    return {
      opacity: appear * interpolate(p, [0, 0.75, 1], [1, 1, 0]),
      transform: [
        { translateX: dx * eased },
        { translateY: dy * eased - idle.value * 4 * (1 - p) },
        { scale: (0.6 + appear * 0.4) * (1 - 0.65 * p) }
      ]
    };
  });
}

function useChipStyle(chip: SharedValue<number>, idle: SharedValue<number>, index: number) {
  const pos = CHIPS[index]!;
  const dx = STAGE_W / 2 + BAG_DX - (pos.left + CHIP_W / 2);
  const dy = BAG_Y - (pos.top + 12);
  return useAnimatedStyle(() => {
    const c = chip.value;
    const travel = Math.min(1, c);
    return {
      opacity: Math.min(1, c * 2),
      transform: [
        { translateX: dx * (1 - travel) },
        { translateY: dy * (1 - travel) - idle.value * 3 },
        { scale: 0.3 + 0.7 * c }
      ]
    };
  });
}

function ItemToken({ index }: { index: number }): React.JSX.Element {
  if (index === 0) {
    return (
      <View style={[styles.token, styles.tokenPay]}>
        <IndianRupee size={18} strokeWidth={2.6} color="#FFFFFF" />
      </View>
    );
  }
  if (index === 1) {
    return (
      <View style={[styles.token, styles.tokenLead]}>
        <Users size={18} strokeWidth={2.4} color="#FFFFFF" />
      </View>
    );
  }
  return (
    <View style={[styles.token, styles.tokenChat]}>
      <MessageCircle size={18} strokeWidth={2.4} color="#FFFFFF" />
    </View>
  );
}

export function JeenuSplash({ ready, statusText, onLayout, onFinish }: JeenuSplashProps): React.JSX.Element {
  const { rf } = useResponsiveScale();
  const { isDark, colors } = useAppTheme();
  const splashBg = isDark ? JEENU_SPLASH_BG_DARK : JEENU_SPLASH_BG_LIGHT;
  const assistantName = useAssistantName();
  const wordmarkHasAi = /\bAI$/i.test(assistantName);
  const [reduceMotion, setReduceMotion] = useState<boolean | null>(null);
  const [collected, setCollected] = useState(0);
  const fade = useRef(new RNAnimated.Value(1)).current;
  const idleSlotColor = isDark ? '#334155' : '#94A3B8';
  const chipBorder = isDark ? 'rgba(96, 165, 250, 0.35)' : 'rgba(37, 99, 235, 0.22)';
  const chipBg = isDark ? 'rgba(15, 23, 42, 0.94)' : 'rgba(255, 255, 255, 0.96)';
  const chipTextColor = isDark ? '#E2E8F0' : colors.textPrimary;
  const slotBorder = isDark ? '#1E293B' : colors.border;
  const slotFilledBorder = isDark ? 'rgba(96, 165, 250, 0.5)' : 'rgba(37, 99, 235, 0.35)';
  const slotFilledBg = isDark ? 'rgba(30, 41, 59, 0.9)' : 'rgba(239, 246, 255, 0.95)';

  const clock = useSharedValue(0);
  const idle = useSharedValue(0);
  const blink = useSharedValue(1);
  const glow = useSharedValue(0);
  const chips = [useSharedValue(0), useSharedValue(0), useSharedValue(0)];

  useEffect(() => {
    void AccessibilityInfo.isReduceMotionEnabled()
      .then(setReduceMotion)
      .catch(() => setReduceMotion(false));
  }, []);

  useEffect(() => {
    if (reduceMotion === null) return;
    if (reduceMotion) {
      clock.value = T.show;
      setCollected(ITEMS.length);
      chips.forEach((chip) => {
        chip.value = withTiming(1, { duration: 300 });
      });
      return;
    }
    clock.value = withTiming(T.show, { duration: T.show, easing: Easing.linear });
    const close = () => withTiming(0.08, { duration: 70, easing: Easing.in(Easing.quad) });
    const open = () => withTiming(1, { duration: 120, easing: Easing.out(Easing.quad) });
    blink.value = withRepeat(
      withSequence(withDelay(1300, close()), open(), withDelay(1700, close()), open(), withDelay(110, close()), open()),
      -1,
      false
    );
    idle.value = withRepeat(withTiming(1, { duration: 1200, easing: Easing.inOut(Easing.sin) }), -1, true);
    glow.value = withRepeat(withTiming(1, { duration: 1200, easing: Easing.inOut(Easing.sin) }), -1, true);
    chips.forEach((chip, i) => {
      chip.value = withDelay(
        T.show + i * 140,
        withSequence(withTiming(1.12, { duration: 300, easing: Easing.out(Easing.cubic) }), withTiming(1, { duration: 140 }))
      );
    });
    const timers = ITEMS.map((item, i) => setTimeout(() => setCollected(i + 1), item.at + COLLECT_MS));
    return () => timers.forEach(clearTimeout);
    // Shared values are stable refs; the chip array is rebuilt each render but holds the same values.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [reduceMotion]);

  useEffect(() => {
    if (!ready) return;
    let settled = false;
    const finish = () => {
      if (settled) return;
      settled = true;
      onFinish?.();
    };

    // Web has no native animated driver; useNativeDriver:true can end with finished:false
    // and leave this splash at opacity 0 forever over a black canvas.
    RNAnimated.timing(fade, {
      toValue: 0,
      duration: FADE_OUT_MS,
      easing: RNEasing.in(RNEasing.quad),
      useNativeDriver: Platform.OS !== 'web'
    }).start(({ finished }) => {
      if (finished) finish();
    });
    const fallback = setTimeout(finish, FADE_OUT_MS + 80);
    return () => {
      clearTimeout(fallback);
      fade.stopAnimation();
    };
  }, [fade, onFinish, ready]);

  const botStyle = useAnimatedStyle(() => {
    const t = clock.value;
    const x = botXAt(t);
    const walking = isWalking(t);
    // The legs do the stepping; the body only rises a little and leans onto the planted leg.
    const stepHop = walking ? Math.abs(Math.sin(x / STEP_RATE)) * 3 : 0;
    const waddle = walking ? -Math.sin(x / STEP_RATE) * 3 : 0;
    // Bend down to pick up the two ground items; jump up for the one above the head.
    const dipA = Math.sin(interpolate(t, [T.collectA, T.collectA + 250], [0, Math.PI], Extrapolation.CLAMP));
    const dipB = Math.sin(interpolate(t, [T.collectB, T.collectB + 250], [0, Math.PI], Extrapolation.CLAMP));
    const jump = Math.sin(interpolate(t, [T.collectC - 60, T.collectC + 300], [0, Math.PI], Extrapolation.CLAMP));
    const dip = Math.max(dipA, dipB);
    const settled = t >= T.collectC;
    const facingLeft = t > T.walkC && t < T.collectC;
    return {
      opacity: interpolate(t, [0, 200], [0, 1], Extrapolation.CLAMP),
      transform: [
        { translateX: x },
        { translateY: -stepHop + dip * 6 - jump * 26 - (settled ? idle.value * 5 : 0) },
        { rotate: `${waddle + dip * 6}deg` },
        { scaleX: (facingLeft ? -1 : 1) * (1 + dip * 0.04) },
        { scaleY: 1 - dip * 0.06 + (settled ? idle.value * 0.012 : 0) }
      ]
    };
  });

  const shadowStyle = useAnimatedStyle(() => {
    const t = clock.value;
    const x = botXAt(t);
    const lift = isWalking(t) ? Math.abs(Math.sin(x / STEP_RATE)) * 0.5 : 0;
    const jump = Math.sin(interpolate(t, [T.collectC - 60, T.collectC + 300], [0, Math.PI], Extrapolation.CLAMP));
    return {
      opacity: (0.5 - lift * 0.15 - jump * 0.25) * interpolate(t, [0, 200], [0, 1], Extrapolation.CLAMP),
      transform: [{ translateX: x }, { scaleX: 1 - lift * 0.15 - jump * 0.35 }]
    };
  });

  const legLeftStyle = useLegStyle(clock, 1);
  const legRightStyle = useLegStyle(clock, -1);

  const blinkStyle = useAnimatedStyle(() => ({ transform: [{ scaleY: blink.value }] }));

  const glowStyle = useAnimatedStyle(() => ({
    opacity: (0.25 + glow.value * 0.3) * interpolate(clock.value, [T.collectC, T.show], [0.4, 1], Extrapolation.CLAMP),
    transform: [{ scale: 1 + glow.value * 0.1 }]
  }));

  const itemStyles = [useItemStyle(clock, idle, 0), useItemStyle(clock, idle, 1), useItemStyle(clock, idle, 2)];
  const chipStyles = [useChipStyle(chips[0]!, idle, 0), useChipStyle(chips[1]!, idle, 1), useChipStyle(chips[2]!, idle, 2)];

  return (
    <RNAnimated.View style={[styles.root, { backgroundColor: splashBg, opacity: fade }]} onLayout={onLayout}>
      <View style={styles.stage} accessible accessibilityLabel={`${assistantName} collects your sales, leads and chats`}>
        <Animated.View
          style={[styles.glowOuter, glowStyle, { backgroundColor: isDark ? 'rgba(16, 185, 129, 0.14)' : 'rgba(16, 185, 129, 0.1)' }]}
        />
        <Animated.View
          style={[styles.glowInner, glowStyle, { backgroundColor: isDark ? 'rgba(59, 130, 246, 0.16)' : 'rgba(37, 99, 235, 0.1)' }]}
        />
        <Animated.View
          style={[styles.shadow, shadowStyle, { backgroundColor: isDark ? '#000000' : 'rgba(15, 23, 42, 0.18)' }]}
        />

        {ITEMS.map((item, i) => (
          <Animated.View key={item.key} style={[styles.item, { left: item.left, top: item.top }, itemStyles[i]]}>
            <ItemToken index={i} />
          </Animated.View>
        ))}

        <Animated.View style={[styles.bot, botStyle]}>
          <Animated.Image source={botLegLeft} style={[styles.layer, styles.legLeft, legLeftStyle]} />
          <Animated.Image source={botLegRight} style={[styles.layer, styles.legRight, legRightStyle]} />
          <Animated.Image source={botBody} style={styles.layer} />
          <Animated.Image source={botEyes} style={[styles.layer, styles.eyes, blinkStyle]} />
        </Animated.View>

        <Animated.View style={[styles.chip, CHIPS[0], chipStyles[0], { borderColor: chipBorder, backgroundColor: chipBg }]}>
          <TrendingUp size={12} strokeWidth={2.4} color="#16A34A" />
          <Text numberOfLines={1} style={[styles.chipText, { fontSize: rf(11), color: chipTextColor }]}>Sales +24%</Text>
        </Animated.View>
        <Animated.View style={[styles.chip, CHIPS[1], chipStyles[1], { borderColor: chipBorder, backgroundColor: chipBg }]}>
          <Users size={12} strokeWidth={2.4} color="#2563EB" />
          <Text numberOfLines={1} style={[styles.chipText, { fontSize: rf(11), color: chipTextColor }]}>3 new leads</Text>
        </Animated.View>
        <Animated.View style={[styles.chip, CHIPS[2], chipStyles[2], { borderColor: chipBorder, backgroundColor: chipBg }]}>
          <CheckCircle2 size={12} strokeWidth={2.4} color="#0891B2" />
          <Text numberOfLines={1} style={[styles.chipText, { fontSize: rf(11), color: chipTextColor }]}>Follow-ups done</Text>
        </Animated.View>
      </View>

      <View style={styles.tray}>
        {ITEMS.map((item, i) => (
          <View
            key={item.key}
            style={[
              styles.slot,
              { borderColor: slotBorder },
              i < collected ? { borderColor: slotFilledBorder, backgroundColor: slotFilledBg } : null
            ]}
          >
            {i === 0 ? (
              <IndianRupee size={12} strokeWidth={2.6} color={i < collected ? '#16A34A' : idleSlotColor} />
            ) : i === 1 ? (
              <Users size={12} strokeWidth={2.4} color={i < collected ? '#2563EB' : idleSlotColor} />
            ) : (
              <MessageCircle size={12} strokeWidth={2.4} color={i < collected ? '#0891B2' : idleSlotColor} />
            )}
          </View>
        ))}
        <Text style={[styles.trayText, { fontSize: rf(11.5), color: colors.textSecondary }]}>
          {collected < ITEMS.length ? `Collecting ${collected}/${ITEMS.length}` : 'All collected'}
        </Text>
      </View>

      <Text
        numberOfLines={1}
        adjustsFontSizeToFit
        style={[styles.wordmark, { fontSize: rf(28), color: colors.textPrimary }]}
      >
        {wordmarkHasAi ? (
          <>
            {assistantName.slice(0, -2).trimEnd()} <Text style={styles.wordmarkAccent}>{assistantName.slice(-2)}</Text>
          </>
        ) : (
          <>
            {assistantName} <Text style={styles.wordmarkAccent}>AI</Text>
          </>
        )}
      </Text>
      <Text style={[styles.subtitle, { fontSize: rf(13.5), color: colors.textSecondary }]}>Autonomous Business OS</Text>
      <Text style={[styles.status, { fontSize: rf(12), color: colors.textMuted }]}>{statusText ?? ' '}</Text>
    </RNAnimated.View>
  );
}

const styles = StyleSheet.create({
  root: {
    ...StyleSheet.absoluteFill,
    alignItems: 'center',
    justifyContent: 'center'
  },
  stage: {
    width: STAGE_W,
    height: STAGE_H
  },
  glowOuter: {
    position: 'absolute',
    left: (STAGE_W - 200) / 2,
    top: BOT_TOP + BOT_SIZE / 2 - 100,
    width: 200,
    height: 200,
    borderRadius: 100
  },
  glowInner: {
    position: 'absolute',
    left: (STAGE_W - 140) / 2,
    top: BOT_TOP + BOT_SIZE / 2 - 70,
    width: 140,
    height: 140,
    borderRadius: 70
  },
  shadow: {
    position: 'absolute',
    left: (STAGE_W - 104) / 2,
    top: BOT_TOP + BOT_SIZE * 0.88,
    width: 104,
    height: 13,
    borderRadius: 7
  },
  bot: {
    position: 'absolute',
    left: (STAGE_W - BOT_SIZE) / 2,
    top: BOT_TOP,
    width: BOT_SIZE,
    height: BOT_SIZE,
    transformOrigin: 'bottom'
  },
  layer: {
    position: 'absolute',
    left: 0,
    top: 0,
    width: BOT_SIZE,
    height: BOT_SIZE
  },
  /** Pivot points measured on the 720px source: hips at y 66.8%, eyes centred at y 29.6%. */
  legLeft: {
    transformOrigin: '43% 66.8%'
  },
  legRight: {
    transformOrigin: '57% 66.8%'
  },
  eyes: {
    transformOrigin: '50% 29.6%'
  },
  item: {
    position: 'absolute',
    width: ITEM_SIZE,
    height: ITEM_SIZE
  },
  token: {
    flex: 1,
    borderRadius: ITEM_SIZE / 2,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 2,
    borderColor: 'rgba(255,255,255,0.85)',
    shadowOpacity: 0.8,
    shadowRadius: 8,
    shadowOffset: { width: 0, height: 0 },
    elevation: 6
  },
  tokenPay: {
    backgroundColor: '#16A34A',
    shadowColor: '#4ADE80'
  },
  tokenLead: {
    backgroundColor: '#2563EB',
    shadowColor: '#60A5FA'
  },
  tokenChat: {
    backgroundColor: '#0891B2',
    shadowColor: '#22D3EE'
  },
  chip: {
    position: 'absolute',
    width: CHIP_W,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 5,
    paddingVertical: 5,
    borderRadius: 999,
    borderWidth: 1
  },
  chipText: {
    fontFamily: FONT_FAMILY.semibold
  },
  tray: {
    marginTop: 2,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6
  },
  slot: {
    width: 22,
    height: 22,
    borderRadius: 11,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center'
  },
  trayText: {
    marginLeft: 4,
    fontFamily: FONT_FAMILY.medium
  },
  wordmark: {
    marginTop: 12,
    fontFamily: FONT_FAMILY.bold,
    letterSpacing: -0.5
  },
  wordmarkAccent: {
    color: '#60A5FA'
  },
  subtitle: {
    marginTop: 4,
    fontFamily: FONT_FAMILY.medium,
    letterSpacing: 0.4
  },
  status: {
    position: 'absolute',
    bottom: 48,
    fontFamily: FONT_FAMILY.medium
  }
});
