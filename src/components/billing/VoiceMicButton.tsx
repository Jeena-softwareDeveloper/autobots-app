import { Mic, Square, X } from 'lucide-react-native';
import React, { useEffect } from 'react';
import { Pressable, Text, View } from 'react-native';
import Animated, {
  Easing,
  useAnimatedStyle,
  useSharedValue,
  withDelay,
  withRepeat,
  withSequence,
  withTiming
} from 'react-native-reanimated';
import { COLORS } from '../../config/theme';
import { lightTap } from '../../native/haptics';

export interface VoiceMicButtonProps {
  recording: boolean;
  parsing: boolean;
  durationMs: number;
  onPressToggle: () => void;
  onPressCancel?: () => void;
}

const AMPLITUDE_BARS = [
  { id: 'a1', delayMs: 0, maxH: 18 },
  { id: 'a2', delayMs: 140, maxH: 24 },
  { id: 'a3', delayMs: 80, maxH: 16 }
] as const;

function AmplitudeBar({
  active,
  delayMs,
  maxH
}: {
  active: boolean;
  delayMs: number;
  maxH: number;
}): React.JSX.Element {
  const height = useSharedValue(6);

  useEffect(() => {
    if (!active) {
      height.value = 6;
      return;
    }

    height.value = withDelay(
      delayMs,
      withRepeat(
        withSequence(
          withTiming(maxH, { duration: 260, easing: Easing.inOut(Easing.ease) }),
          withTiming(6, { duration: 260, easing: Easing.inOut(Easing.ease) })
        ),
        -1,
        false
      )
    );
  }, [active, delayMs, height, maxH]);

  const barStyle = useAnimatedStyle(() => ({
    height: height.value
  }));

  return (
    <Animated.View
      style={[
        { width: 4, borderRadius: 9999, backgroundColor: COLORS.primary },
        barStyle
      ]}
    />
  );
}

function formatDuration(ms: number): string {
  const totalSeconds = Math.floor(ms / 1000);
  const mins = Math.floor(totalSeconds / 60);
  const secs = totalSeconds % 60;
  return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
}

export function VoiceMicButton({
  recording,
  parsing,
  durationMs,
  onPressToggle,
  onPressCancel
}: VoiceMicButtonProps): React.JSX.Element {
  return (
    <View className="items-center py-2">
      <Pressable
        onPress={() => {
          lightTap();
          onPressToggle();
        }}
        disabled={parsing}
        android_ripple={{ color: 'rgba(255, 255, 255, 0.2)', borderless: true }}
        style={({ pressed }) => [
          { width: 64, height: 64 },
          pressed && !parsing ? { opacity: 0.72 } : undefined
        ]}
        className={`items-center justify-center rounded-full ${
          recording
            ? 'bg-danger'
            : parsing
              ? 'bg-primary/60'
              : 'bg-primary'
        }`}
        accessibilityRole="button"
        accessibilityLabel={recording ? 'Stop recording' : 'Tap to speak bill'}
      >
        {recording ? (
          <Square size={22} strokeWidth={1.75} color="#FFFFFF" fill="#FFFFFF" />
        ) : (
          <Mic size={26} strokeWidth={1.75} color="#FFFFFF" />
        )}
      </Pressable>

      {recording ? (
        <View className="mt-3 flex-row items-center gap-3">
          <View className="h-6 flex-row items-center gap-1">
            {AMPLITUDE_BARS.map((bar) => (
              <AmplitudeBar
                key={bar.id}
                active={recording}
                delayMs={bar.delayMs}
                maxH={bar.maxH}
              />
            ))}
          </View>
          <Text
            style={{
              fontSize: 15,
              fontWeight: '600',
              fontVariant: ['tabular-nums']
            }}
            className="font-mono text-ink"
          >
            {formatDuration(durationMs)}
          </Text>
          {onPressCancel ? (
            <Pressable
              onPress={onPressCancel}
              android_ripple={{ color: 'rgba(0, 0, 0, 0.06)' }}
              style={({ pressed }) => (pressed ? { opacity: 0.72 } : undefined)}
              className="min-h-[34px] flex-row items-center rounded-full border border-border px-3"
              accessibilityRole="button"
            >
              <X size={13} strokeWidth={1.75} color={COLORS.textSecondary} />
              <Text style={{ fontSize: 12, fontWeight: '500' }} className="ml-1 text-secondary">
                Cancel
              </Text>
            </Pressable>
          ) : null}
        </View>
      ) : (
        <Text
          style={{ fontSize: 14, fontWeight: '500' }}
          className="mt-2.5 text-ink"
        >
          {parsing ? 'Drafting GST bill...' : 'Tap mic to speak bill'}
        </Text>
      )}
    </View>
  );
}
