import { ArrowLeft, ChevronDown, Menu, Settings } from 'lucide-react-native';
import React from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { COLORS } from '../../config/theme';
import { lightTap } from '../../native/haptics';
import { useAuthStore } from '../../store/authStore';
import { useSidebarStore } from '../../store/sidebarStore';
import { useTenantStore } from '../../store/tenantStore';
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

  if (props.variant === 'workspace') {
    return (
      <View
        style={{
          height: 52,
          backgroundColor: '#FFFFFF',
          paddingHorizontal: 14,
          borderBottomWidth: 1,
          borderBottomColor: '#E2E8F0'
        }}
        className="flex-row items-center justify-between"
      >
        <Pressable
          onPress={() => {
            lightTap();
            openSidebar();
          }}
          android_ripple={{ color: 'rgba(0, 0, 0, 0.06)', borderless: true }}
          style={({ pressed }) => (pressed ? { opacity: 0.72 } : undefined)}
          className="mr-1.5 h-10 w-10 items-center justify-center rounded-full"
          accessibilityRole="button"
          accessibilityLabel="Open navigation sidebar"
        >
          <Menu size={21} strokeWidth={1.9} color={COLORS.textPrimary} />
        </Pressable>

        <Pressable
          onPress={props.onPressWorkspace}
          disabled={!props.onPressWorkspace}
          android_ripple={{ color: 'rgba(0, 0, 0, 0.06)' }}
          style={({ pressed }) => (pressed ? { opacity: 0.72 } : undefined)}
          className="min-h-[48px] flex-1 flex-row items-center pr-3"
          accessibilityRole="button"
          accessibilityLabel="Switch business workspace"
        >
          <View className="flex-shrink justify-center">
            <Text
              numberOfLines={1}
              ellipsizeMode="tail"
              style={{ fontSize: 15, fontWeight: '600', color: '#0F172A', lineHeight: 19 }}
            >
              {activeTenant?.businessName ?? 'Select workspace'}
            </Text>
            {props.subtitle ? (
              <View className="flex-row items-center gap-1.5">
                <View
                  style={{
                    width: 6,
                    height: 6,
                    borderRadius: 3,
                    backgroundColor: '#16A34A'
                  }}
                />
                <Text
                  numberOfLines={1}
                  ellipsizeMode="tail"
                  style={{ fontSize: 11, fontWeight: '500', color: '#64748B', lineHeight: 14 }}
                >
                  {props.subtitle}
                </Text>
              </View>
            ) : null}
          </View>
          {props.onPressWorkspace ? (
            <ChevronDown
              size={18}
              strokeWidth={1.75}
              color={COLORS.textSecondary}
              className="ml-1"
            />
          ) : null}
        </Pressable>

        <View className="flex-row items-center gap-1">
          {props.onPressSettings ? (
            <Pressable
              onPress={props.onPressSettings}
              android_ripple={{ color: 'rgba(0, 0, 0, 0.06)', borderless: true }}
              style={({ pressed }) => (pressed ? { opacity: 0.72 } : undefined)}
              className="min-h-[48px] min-w-[48px] items-center justify-center rounded-full"
              accessibilityRole="button"
              accessibilityLabel="Settings"
            >
              <Settings size={21} strokeWidth={1.75} color={COLORS.textPrimary} />
            </Pressable>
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
      style={{
        height: 52,
        backgroundColor: '#FFFFFF',
        paddingHorizontal: 14,
        borderBottomWidth: 1,
        borderBottomColor: '#E2E8F0'
      }}
      className="flex-row items-center justify-between"
    >
      <View className="flex-1 flex-row items-center pr-2">
        {props.onBack ? (
          <Pressable
            onPress={props.onBack}
            android_ripple={{ color: 'rgba(0, 0, 0, 0.06)', borderless: true }}
            style={({ pressed }) => (pressed ? { opacity: 0.72 } : undefined)}
            className="mr-1.5 h-10 w-10 items-center justify-center rounded-full"
            accessibilityRole="button"
            accessibilityLabel="Go back"
          >
            <ArrowLeft size={22} strokeWidth={1.75} color="#0F172A" />
          </Pressable>
        ) : null}

        {props.leftElement ? <View className="mr-2.5">{props.leftElement}</View> : null}

        <View className="flex-1 justify-center">
          <Text
            numberOfLines={1}
            ellipsizeMode="tail"
            style={{ fontSize: 15, fontWeight: '600', color: '#0F172A', lineHeight: 19 }}
          >
            {props.title}
          </Text>
          {props.subtitle ? (
            <Text
              numberOfLines={1}
              ellipsizeMode="tail"
              style={{ fontSize: 11, fontWeight: '500', color: '#64748B', lineHeight: 14 }}
            >
              {props.subtitle}
            </Text>
          ) : null}
        </View>
      </View>

      {props.rightAction ? (
        <View className="pl-2">{props.rightAction}</View>
      ) : props.onBack ? (
        <View style={{ width: 40 }} />
      ) : null}
    </View>
  );
}
