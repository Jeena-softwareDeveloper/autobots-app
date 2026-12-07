import { ChevronRight } from 'lucide-react-native';
import React from 'react';
import {
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
  type ViewStyle
} from 'react-native';
import { lightTap } from '../../native/haptics';
import { useResponsiveScale } from '../../theme/responsive';
import { DESIGN_TOKENS } from '../../theme/tokens';
import { FONT_FAMILY } from '../../theme/typography';
import { useAppTheme } from '../../theme/useAppTheme';

export const SETTINGS_BLUE = DESIGN_TOKENS.primary;

export function SettingsSectionLabel({
  label
}: {
  label: string;
}): React.JSX.Element {
  const { rf } = useResponsiveScale();

  return (
    <Text style={[styles.sectionLabel, { fontSize: rf(12.5) }]}>
      {label}
    </Text>
  );
}

export function SettingsGroupCard({
  children,
  style
}: {
  children: React.ReactNode;
  style?: ViewStyle;
}): React.JSX.Element {
  const { colors, isDark } = useAppTheme();

  return (
    <View
      style={[
        styles.groupCard,
        {
          backgroundColor: colors.surface,
          borderColor: isDark ? '#27272A' : '#E2E8F0'
        },
        style
      ]}
    >
      {children}
    </View>
  );
}

export function SettingsDivider(): React.JSX.Element {
  const { isDark } = useAppTheme();

  return (
    <View
      style={[
        styles.divider,
        { backgroundColor: isDark ? '#1F2937' : '#F1F5F9' }
      ]}
    />
  );
}

export interface SettingsNavRowProps {
  title: string;
  subtitle?: string;
  icon: React.ReactNode;
  iconBackground: string;
  onPress: () => void;
  rightElement?: React.ReactNode;
  accessibilityLabel?: string;
}

export function SettingsNavRow({
  title,
  subtitle,
  icon,
  iconBackground,
  onPress,
  rightElement,
  accessibilityLabel
}: SettingsNavRowProps): React.JSX.Element {
  const { colors } = useAppTheme();
  const { rf } = useResponsiveScale();

  return (
    <TouchableOpacity
      activeOpacity={0.76}
      onPress={() => {
        lightTap();
        onPress();
      }}
      style={styles.navRow}
      accessibilityRole="button"
      accessibilityLabel={accessibilityLabel ?? title}
    >
      <View style={[styles.iconBadge, { backgroundColor: iconBackground }]}>
        {icon}
      </View>

      <View style={styles.rowTextWrap}>
        <Text
          numberOfLines={2}
          style={[
            styles.rowTitle,
            { fontSize: rf(15), color: colors.textPrimary }
          ]}
        >
          {title}
        </Text>
        {subtitle ? (
          <Text
            numberOfLines={2}
            style={[styles.rowSubtitle, { fontSize: rf(12.5) }]}
          >
            {subtitle}
          </Text>
        ) : null}
      </View>

      <View style={styles.rowRight}>
        {rightElement ?? (
          <ChevronRight size={18} strokeWidth={1.9} color={colors.textMuted} />
        )}
      </View>
    </TouchableOpacity>
  );
}

const styles = StyleSheet.create({
  sectionLabel: {
    fontFamily: FONT_FAMILY.semibold,
    color: '#64748B',
    marginBottom: 8,
    marginLeft: 4
  },
  groupCard: {
    borderRadius: 16,
    borderWidth: 1,
    overflow: 'hidden'
  },
  divider: {
    height: 1,
    width: '100%'
  },
  navRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 14,
    paddingVertical: 13,
    gap: 12
  },
  iconBadge: {
    width: 36,
    height: 36,
    borderRadius: 10,
    alignItems: 'center',
    justifyContent: 'center',
    flexShrink: 0
  },
  rowTextWrap: {
    flex: 1,
    justifyContent: 'center'
  },
  rowTitle: {
    fontFamily: FONT_FAMILY.semibold
  },
  rowSubtitle: {
    marginTop: 2,
    fontFamily: FONT_FAMILY.regular,
    color: '#64748B'
  },
  rowRight: {
    flexShrink: 0,
    alignItems: 'flex-end',
    justifyContent: 'center'
  }
});
