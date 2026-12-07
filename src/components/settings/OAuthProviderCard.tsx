import React from 'react';
import {
  ActivityIndicator,
  StyleSheet,
  Text,
  TouchableOpacity,
  View
} from 'react-native';
import { lightTap } from '../../native/haptics';
import { useResponsiveScale } from '../../theme/responsive';
import {
  getStatusPalette,
  mapConnectionToUnifiedStatus
} from '../../theme/statusTokens';
import { FONT_FAMILY } from '../../theme/typography';
import { useAppTheme } from '../../theme/useAppTheme';
import type {
  OAuthConnectionSummary,
  OAuthProvider
} from '../../types/tenant.types';
import { StatusFixLine } from '../ui/StatusFixLine';

export interface OAuthProviderMeta {
  provider: OAuthProvider;
  title: string;
  description: string;
}

export interface OAuthProviderCardProps {
  meta: OAuthProviderMeta;
  icon: React.ReactNode;
  iconBackground: string;
  connection?: OAuthConnectionSummary;
  loading?: boolean;
  onConnect: () => void;
  onDisconnect: () => void;
}

export function OAuthProviderCard({
  meta,
  icon,
  iconBackground,
  connection,
  loading = false,
  onConnect,
  onDisconnect
}: OAuthProviderCardProps): React.JSX.Element {
  const { colors, isDark } = useAppTheme();
  const { rf } = useResponsiveScale();
  const status = connection?.status ?? 'DISCONNECTED';
  const unifiedStatus = mapConnectionToUnifiedStatus(status);
  const palette = getStatusPalette(unifiedStatus, isDark);
  const isConnected = unifiedStatus === 'active';

  const subtitle =
    isConnected && connection?.externalAccountId
      ? connection.externalAccountId
      : meta.description;

  return (
    <View style={styles.outerWrap}>
      <View style={styles.row}>
        <View style={[styles.iconBox, { backgroundColor: iconBackground }]}>
          {icon}
        </View>

        <View style={styles.textWrap}>
          <Text
            numberOfLines={1}
            style={[
              styles.title,
              { fontSize: rf(15), color: colors.textPrimary }
            ]}
          >
            {meta.title}
          </Text>
          <Text
            numberOfLines={2}
            style={[styles.subtitle, { fontSize: rf(12.5) }]}
          >
            {subtitle}
          </Text>
        </View>

        <TouchableOpacity
          activeOpacity={0.78}
          disabled={loading}
          onPress={() => {
            lightTap();
            if (isConnected) {
              onDisconnect();
            } else {
              onConnect();
            }
          }}
          style={[
            styles.statusPill,
            {
              backgroundColor: palette.bg,
              borderColor: palette.border
            }
          ]}
          accessibilityRole="button"
          accessibilityLabel={`${meta.title}: ${palette.label}`}
        >
          {loading ? (
            <ActivityIndicator size="small" color={palette.color} />
          ) : (
            <Text
              style={[
                styles.statusPillText,
                { fontSize: rf(12.5), color: palette.color }
              ]}
            >
              {palette.label}
            </Text>
          )}
        </TouchableOpacity>
      </View>

      {unifiedStatus === 'disconnected' ? (
        <StatusFixLine
          tone="disconnected"
          message={`${meta.title} disconnected. Reconnect`}
          actionLabel="Reconnect"
          disabled={loading}
          onPress={onConnect}
        />
      ) : unifiedStatus === 'attention' ? (
        <StatusFixLine
          tone="attention"
          message={`${meta.title} token expired. Needs attention`}
          actionLabel="Reconnect"
          disabled={loading}
          onPress={onConnect}
        />
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  outerWrap: {
    paddingHorizontal: 14,
    paddingVertical: 14
  },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 12
  },
  iconBox: {
    width: 40,
    height: 40,
    borderRadius: 11,
    alignItems: 'center',
    justifyContent: 'center',
    flexShrink: 0
  },
  textWrap: {
    flex: 1,
    justifyContent: 'center'
  },
  title: {
    fontFamily: FONT_FAMILY.semibold
  },
  subtitle: {
    marginTop: 2,
    fontFamily: FONT_FAMILY.regular,
    color: '#64748B'
  },
  statusPill: {
    minWidth: 94,
    minHeight: 44,
    paddingHorizontal: 12,
    borderRadius: 999,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
    flexShrink: 0
  },
  statusPillText: {
    fontFamily: FONT_FAMILY.semibold
  }
});
