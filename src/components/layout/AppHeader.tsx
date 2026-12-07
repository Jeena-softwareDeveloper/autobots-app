import { ArrowLeft, ChevronDown, Menu, Settings } from 'lucide-react-native';
import React from 'react';
import { StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { lightTap } from '../../native/haptics';
import { useAuthStore } from '../../store/authStore';
import { useSidebarStore } from '../../store/sidebarStore';
import { useTenantStore } from '../../store/tenantStore';
import { useResponsiveScale } from '../../theme/responsive';
import { FONT_FAMILY } from '../../theme/typography';
import { useAppTheme } from '../../theme/useAppTheme';
import { Avatar } from '../ui/Avatar';

interface WorkspaceHeaderProps {
  variant: 'workspace';
  subtitle?: string;
  onPressWorkspace?: () => void;
  onPressSettings?: () => void;
  onPressProfile?: () => void;
}

interface ContextualHeaderProps {
  variant: 'contextual';
  title: string;
  subtitle?: string;
  leftElement?: React.ReactNode;
  onBack?: () => void;
  rightAction?: React.ReactNode;
}

export type AppHeaderProps = WorkspaceHeaderProps | ContextualHeaderProps;

export function AppHeader(props: AppHeaderProps): React.JSX.Element {
  const activeTenant = useTenantStore((state) => state.activeTenant);
  const profile = useAuthStore((state) => state.profile);
  const openSidebar = useSidebarStore((state) => state.openSidebar);
  const { colors, isDark } = useAppTheme();
  const { rf } = useResponsiveScale();

  if (props.variant === 'workspace') {
    return (
      <View
        style={[
          styles.headerBar,
          {
            backgroundColor: colors.surface,
            borderBottomColor: colors.border
          }
        ]}
      >
        <TouchableOpacity
          activeOpacity={0.7}
          delayPressIn={0}
          hitSlop={{ top: 10, bottom: 10, left: 10, right: 12 }}
          onPress={() => {
            openSidebar();
            lightTap();
          }}
          style={[
            styles.iconTarget,
            styles.menuSurface,
            {
              backgroundColor: isDark ? '#18181B' : '#F8FAFC',
              borderColor: colors.border
            }
          ]}
          accessibilityRole="button"
          accessibilityLabel="Open navigation menu"
        >
          <Menu size={20} strokeWidth={2.1} color={colors.textPrimary} />
        </TouchableOpacity>

        <TouchableOpacity
          activeOpacity={0.76}
          onPress={props.onPressWorkspace}
          disabled={!props.onPressWorkspace}
          style={styles.workspaceTitleTap}
          accessibilityRole="button"
          accessibilityLabel="Switch business workspace"
        >
          <Text
            numberOfLines={1}
            ellipsizeMode="tail"
            style={[
              styles.headerTitle,
              { fontSize: rf(18), color: colors.textPrimary }
            ]}
          >
            {activeTenant?.businessName ?? 'Select workspace'}
          </Text>
          {props.onPressWorkspace ? (
            <ChevronDown
              size={18}
              strokeWidth={2}
              color={colors.textSecondary}
            />
          ) : null}
        </TouchableOpacity>

        <View style={styles.rightCluster}>
          {props.onPressSettings ? (
            <TouchableOpacity
              activeOpacity={0.76}
              onPress={() => {
                lightTap();
                props.onPressSettings?.();
              }}
              style={styles.iconTarget}
              accessibilityRole="button"
              accessibilityLabel="Settings"
            >
              <Settings size={20} strokeWidth={1.9} color={colors.textPrimary} />
            </TouchableOpacity>
          ) : null}
          <Avatar
            fullName={profile?.fullName}
            avatarUrl={profile?.avatarUrl}
            size="sm"
            onPress={props.onPressProfile}
          />
        </View>
      </View>
    );
  }

  return (
    <View
      style={[
        styles.headerBar,
        {
          backgroundColor: colors.surface,
          borderBottomColor: colors.border
        }
      ]}
    >
      <View style={styles.contextualLeft}>
        {props.onBack ? (
          <TouchableOpacity
            activeOpacity={0.72}
            delayPressIn={0}
            hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}
            onPress={() => {
              lightTap();
              props.onBack?.();
            }}
            style={styles.iconTarget}
            accessibilityRole="button"
            accessibilityLabel="Go back"
          >
            <ArrowLeft size={21} strokeWidth={2} color={colors.textPrimary} />
          </TouchableOpacity>
        ) : null}

        {props.leftElement ? (
          <View style={styles.leftSlot}>{props.leftElement}</View>
        ) : null}

        <Text
          numberOfLines={1}
          ellipsizeMode="tail"
          style={[
            styles.headerTitle,
            styles.contextualTitleFlex,
            { fontSize: rf(18), color: colors.textPrimary }
          ]}
        >
          {props.title}
        </Text>
      </View>

      {props.rightAction ? (
        <View style={styles.rightSlot}>{props.rightAction}</View>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  headerBar: {
    height: 56,
    paddingHorizontal: 14,
    borderBottomWidth: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 8
  },
  iconTarget: {
    width: 40,
    height: 40,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
    flexShrink: 0
  },
  menuSurface: {
    borderWidth: 1
  },
  workspaceTitleTap: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingRight: 8
  },
  contextualLeft: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8
  },
  leftSlot: {
    flexShrink: 0
  },
  contextualTitleFlex: {
    flex: 1
  },
  headerTitle: {
    fontFamily: FONT_FAMILY.bold,
    letterSpacing: -0.2
  },
  rightCluster: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    flexShrink: 0
  },
  rightSlot: {
    flexShrink: 0,
    alignItems: 'flex-end',
    justifyContent: 'center'
  }
});
