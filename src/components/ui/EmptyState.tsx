import React from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { useResponsiveScale } from '../../theme/responsive';
import { FONT_FAMILY } from '../../theme/typography';
import { useAppTheme } from '../../theme/useAppTheme';
import { Button } from './Button';

export interface EmptyStateProps {
  icon?: React.ReactNode;
  title: string;
  description: string;
  actionLabel?: string;
  onAction?: () => void;
  card?: boolean;
}

export function EmptyState({
  icon,
  title,
  description,
  actionLabel,
  onAction,
  card = false
}: EmptyStateProps): React.JSX.Element {
  const { colors, isDark } = useAppTheme();
  const { rf } = useResponsiveScale();

  return (
    <View
      style={[
        styles.container,
        card
          ? [
              styles.cardContainer,
              {
                backgroundColor: colors.surface,
                borderColor: isDark ? '#27272A' : '#E2E8F0'
              }
            ]
          : undefined
      ]}
    >
      {icon ? (
        <View
          style={[
            styles.iconBox,
            { backgroundColor: isDark ? '#1E293B' : '#EFF6FF' }
          ]}
        >
          {icon}
        </View>
      ) : null}
      <Text
        style={[
          styles.title,
          { fontSize: rf(16), color: colors.textPrimary }
        ]}
      >
        {title}
      </Text>
      <Text
        style={[
          styles.description,
          { fontSize: rf(13.5), color: colors.textSecondary }
        ]}
      >
        {description}
      </Text>
      {actionLabel && onAction ? (
        <Button
          label={actionLabel}
          onPress={onAction}
          variant="primary"
          style={styles.ctaButton}
        />
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 24,
    paddingVertical: 40
  },
  cardContainer: {
    borderRadius: 16,
    borderWidth: 1,
    paddingVertical: 32
  },
  iconBox: {
    width: 56,
    height: 56,
    borderRadius: 16,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 14
  },
  title: {
    textAlign: 'center',
    fontFamily: FONT_FAMILY.bold
  },
  description: {
    marginTop: 6,
    textAlign: 'center',
    fontFamily: FONT_FAMILY.regular,
    lineHeight: 20
  },
  ctaButton: {
    marginTop: 18
  }
});
