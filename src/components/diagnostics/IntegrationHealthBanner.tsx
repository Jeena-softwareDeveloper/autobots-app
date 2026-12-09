import { useQuery } from '@tanstack/react-query';
import { AlertTriangle, RefreshCw } from 'lucide-react-native';
import React from 'react';
import { ActivityIndicator, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { lightTap } from '../../native/haptics';
import { diagnosticsService } from '../../services/diagnosticsService';
import { useResponsiveScale } from '../../theme/responsive';
import { FONT_FAMILY } from '../../theme/typography';
import { useAppTheme } from '../../theme/useAppTheme';

interface Props {
  tenantId: string | null;
  onReconnect: (appKey: string | null) => void;
}

export function IntegrationHealthBanner({ tenantId, onReconnect }: Props): React.JSX.Element | null {
  const { colors, isDark } = useAppTheme();
  const { rf } = useResponsiveScale();

  const healthQuery = useQuery({
    queryKey: ['diagnostics-health', tenantId],
    queryFn: () => diagnosticsService.getHealth(),
    enabled: Boolean(tenantId),
    refetchInterval: 60000,
    staleTime: 30000,
    retry: false
  });

  const issues = healthQuery.data?.issues ?? [];
  if (issues.length === 0) {
    return null;
  }

  const firstIssue = issues[0];
  const needsReconnect = issues.some((issue) => issue.fixAction === 'RECONNECT');

  return (
    <View
      style={[
        styles.card,
        {
          backgroundColor: isDark ? '#451A03' : '#FFF7ED',
          borderColor: isDark ? '#7C2D12' : '#FED7AA'
        }
      ]}
    >
      <View style={styles.headerRow}>
        <AlertTriangle size={16} strokeWidth={2.2} color={isDark ? '#FDBA74' : '#C2410C'} />
        <Text
          style={[
            styles.title,
            { fontSize: rf(13), color: isDark ? '#FDBA74' : '#9A3412' }
          ]}
        >
          {issues.length} app or schedule issue{issues.length === 1 ? '' : 's'}
        </Text>
      </View>

      <Text
        numberOfLines={2}
        style={[styles.message, { fontSize: rf(12), color: isDark ? '#FED7AA' : '#7C2D12' }]}
      >
        {firstIssue
          ? `${firstIssue.message}${issues.length > 1 ? ` (+${issues.length - 1} more)` : ''}`
          : 'Action needed'}
      </Text>
      {firstIssue?.hint ? (
        <Text style={[styles.hint, { fontSize: rf(11.5), color: colors.textSecondary }]}>
          {firstIssue.hint}
        </Text>
      ) : null}

      <View style={styles.actionRow}>
        {needsReconnect ? (
          <TouchableOpacity
            activeOpacity={0.85}
            onPress={() => {
              lightTap();
              onReconnect(firstIssue?.appKey ?? null);
            }}
            style={styles.primaryBtn}
            accessibilityRole="button"
          >
            <Text style={styles.primaryBtnText}>Reconnect</Text>
          </TouchableOpacity>
        ) : null}
        <TouchableOpacity
          activeOpacity={0.85}
          disabled={healthQuery.isFetching}
          onPress={() => {
            lightTap();
            void diagnosticsService
              .getHealth({ refresh: true })
              .then(() => healthQuery.refetch());
          }}
          style={[
            styles.secondaryBtn,
            { backgroundColor: isDark ? '#27272A' : '#FFFFFF', borderColor: colors.border }
          ]}
          accessibilityRole="button"
        >
          {healthQuery.isFetching ? (
            <ActivityIndicator size="small" color={colors.textPrimary} />
          ) : (
            <>
              <RefreshCw size={12} color={colors.textPrimary} />
              <Text style={[styles.secondaryBtnText, { color: colors.textPrimary }]}>Retry</Text>
            </>
          )}
        </TouchableOpacity>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    borderWidth: 1,
    borderRadius: 14,
    padding: 12,
    gap: 6
  },
  headerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6
  },
  title: {
    fontFamily: FONT_FAMILY.bold,
    flexShrink: 1
  },
  message: {
    fontFamily: FONT_FAMILY.medium
  },
  hint: {
    fontFamily: FONT_FAMILY.medium
  },
  actionRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginTop: 4
  },
  primaryBtn: {
    backgroundColor: '#0052CC',
    borderRadius: 999,
    paddingHorizontal: 14,
    paddingVertical: 7
  },
  primaryBtnText: {
    color: '#FFFFFF',
    fontFamily: FONT_FAMILY.bold,
    fontSize: 12
  },
  secondaryBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    borderWidth: 1,
    borderRadius: 999,
    paddingHorizontal: 14,
    paddingVertical: 7
  },
  secondaryBtnText: {
    fontFamily: FONT_FAMILY.bold,
    fontSize: 12
  }
});
