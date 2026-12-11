import { ChevronDown, ChevronUp, PhoneCall } from 'lucide-react-native';
import React, { useState } from 'react';
import { ActivityIndicator, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { lightTap } from '../../native/haptics';
import { useResponsiveScale } from '../../theme/responsive';
import { FONT_FAMILY } from '../../theme/typography';
import { useAppTheme } from '../../theme/useAppTheme';
import type { AiVoiceCall } from '../../types/lead.types';
import { formatTimeAgoOrClock } from '../../utils/date';

interface BadgeTone {
  label: string;
  light: { bg: string; border: string; text: string };
  dark: { bg: string; border: string; text: string };
}

function badgeFor(call: AiVoiceCall): BadgeTone {
  if (call.status === 'INITIATED') {
    return {
      label: 'AI calling…',
      light: { bg: '#F5F3FF', border: '#DDD6FE', text: '#6D28D9' },
      dark: { bg: '#2E1065', border: '#5B21B6', text: '#C4B5FD' }
    };
  }
  if (call.status === 'FAILED') {
    return {
      label: 'AI call failed',
      light: { bg: '#FEF2F2', border: '#FECACA', text: '#B91C1C' },
      dark: { bg: '#450A0A', border: '#7F1D1D', text: '#FCA5A5' }
    };
  }
  switch (call.outcome) {
    case 'INTERESTED':
      return {
        label: 'AI call · Interested',
        light: { bg: '#ECFDF5', border: '#A7F3D0', text: '#047857' },
        dark: { bg: '#052E16', border: '#166534', text: '#6EE7B7' }
      };
    case 'CALLBACK_REQUESTED':
      return {
        label: 'AI call · Callback',
        light: { bg: '#FFFBEB', border: '#FDE68A', text: '#B45309' },
        dark: { bg: '#451A03', border: '#92400E', text: '#FCD34D' }
      };
    case 'NOT_INTERESTED':
      return {
        label: 'AI call · Not interested',
        light: { bg: '#F8FAFC', border: '#E2E8F0', text: '#475569' },
        dark: { bg: '#1E293B', border: '#334155', text: '#CBD5E1' }
      };
    case 'NO_ANSWER':
      return {
        label: 'AI call · No answer',
        light: { bg: '#F8FAFC', border: '#E2E8F0', text: '#64748B' },
        dark: { bg: '#1E293B', border: '#334155', text: '#94A3B8' }
      };
    default:
      return {
        label: 'AI call · Done',
        light: { bg: '#EFF6FF', border: '#BFDBFE', text: '#1D4ED8' },
        dark: { bg: '#172554', border: '#1D4ED8', text: '#93C5FD' }
      };
  }
}

export function AiCallStatusRow({ call }: { call: AiVoiceCall }): React.JSX.Element {
  const { colors, isDark } = useAppTheme();
  const { rf } = useResponsiveScale();
  const [expanded, setExpanded] = useState(false);
  const tone = badgeFor(call);
  const palette = isDark ? tone.dark : tone.light;
  const hasDetails = Boolean(call.summary || call.transcript || call.errorMessage);
  const meta = [
    call.durationSec !== null ? `${Math.max(1, Math.round(call.durationSec / 60))} min` : null,
    formatTimeAgoOrClock(call.completedAt ?? call.createdAt)
  ]
    .filter(Boolean)
    .join(' · ');

  return (
    <View>
      <TouchableOpacity
        activeOpacity={hasDetails ? 0.8 : 1}
        disabled={!hasDetails}
        onPress={() => {
          lightTap();
          setExpanded((prev) => !prev);
        }}
        style={styles.row}
        accessibilityRole="button"
        accessibilityLabel={`${tone.label}. ${hasDetails ? (expanded ? 'Hide' : 'Show') + ' call summary' : ''}`}
      >
        <View style={[styles.badge, { backgroundColor: palette.bg, borderColor: palette.border }]}>
          {call.status === 'INITIATED' ? (
            <ActivityIndicator size="small" color={palette.text} style={styles.spinner} />
          ) : (
            <PhoneCall size={11.5} strokeWidth={2.2} color={palette.text} />
          )}
          <Text numberOfLines={1} style={[styles.badgeText, { fontSize: rf(11), color: palette.text }]}>
            {tone.label}
          </Text>
        </View>
        <Text numberOfLines={1} style={[styles.metaText, { fontSize: rf(11), color: colors.textMuted }]}>
          {meta}
        </Text>
        {hasDetails ? (
          expanded ? (
            <ChevronUp size={14} color={colors.textMuted} />
          ) : (
            <ChevronDown size={14} color={colors.textMuted} />
          )
        ) : null}
      </TouchableOpacity>

      {expanded && hasDetails ? (
        <View
          style={[
            styles.panel,
            { backgroundColor: isDark ? '#111827' : '#F8FAFC', borderColor: colors.border }
          ]}
        >
          {call.summary ? (
            <>
              <Text style={[styles.panelLabel, { fontSize: rf(11), color: colors.textMuted }]}>Summary</Text>
              <Text style={[styles.panelText, { fontSize: rf(12.5), color: colors.textPrimary }]}>
                {call.summary}
              </Text>
            </>
          ) : null}
          {call.transcript ? (
            <>
              <Text style={[styles.panelLabel, { fontSize: rf(11), color: colors.textMuted }]}>Transcript</Text>
              <Text
                numberOfLines={14}
                style={[styles.panelText, { fontSize: rf(12), color: colors.textSecondary }]}
              >
                {call.transcript}
              </Text>
            </>
          ) : null}
          {!call.summary && !call.transcript && call.errorMessage ? (
            <Text style={[styles.panelText, { fontSize: rf(12), color: colors.textSecondary }]}>
              {call.errorMessage}
            </Text>
          ) : null}
        </View>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8
  },
  badge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 999,
    borderWidth: 1,
    flexShrink: 1
  },
  spinner: {
    transform: [{ scale: 0.6 }],
    width: 12,
    height: 12
  },
  badgeText: {
    fontFamily: FONT_FAMILY.semibold
  },
  metaText: {
    fontFamily: FONT_FAMILY.medium,
    flexShrink: 0
  },
  panel: {
    marginTop: 6,
    padding: 10,
    borderRadius: 10,
    borderWidth: StyleSheet.hairlineWidth,
    gap: 4
  },
  panelLabel: {
    fontFamily: FONT_FAMILY.semibold,
    textTransform: 'uppercase',
    letterSpacing: 0.4,
    marginTop: 2
  },
  panelText: {
    fontFamily: FONT_FAMILY.regular,
    lineHeight: 18
  }
});
