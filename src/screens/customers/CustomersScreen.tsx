import type { BottomTabScreenProps } from '@react-navigation/bottom-tabs';
import { type CompositeScreenProps, useNavigation } from '@react-navigation/native';
import type { NativeStackNavigationProp, NativeStackScreenProps } from '@react-navigation/native-stack';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { ArrowLeft, Bot } from 'lucide-react-native';
import React, { useEffect, useState } from 'react';
import {
  ActivityIndicator,
  StyleSheet,
  Text,
  TouchableOpacity,
  View
} from 'react-native';
import { ScreenWrapper } from '../../components/layout/ScreenWrapper';
import { errorPulse, lightTap, successPulse } from '../../native/haptics';
import type {
  AppStackParamList,
  CustomersSegment,
  MainTabParamList
} from '../../navigation/navigationTypes';
import { tenantService } from '../../services/tenantService';
import { useTenantStore } from '../../store/tenantStore';
import { useToastStore } from '../../store/toastStore';
import { useResponsiveScale } from '../../theme/responsive';
import { DESIGN_TOKENS } from '../../theme/tokens';
import { FONT_FAMILY } from '../../theme/typography';
import { useAppTheme } from '../../theme/useAppTheme';
import { InboxListScreen } from '../inbox/InboxListScreen';
import { LeadsRadarScreen } from '../leads/LeadsRadarScreen';

type Props = CompositeScreenProps<
  BottomTabScreenProps<MainTabParamList, 'CustomersTab'>,
  NativeStackScreenProps<AppStackParamList>
>;

export function CustomersScreen({ route }: Props): React.JSX.Element {
  const appNav = useNavigation<NativeStackNavigationProp<AppStackParamList>>();
  const queryClient = useQueryClient();
  const activeTenantId = useTenantStore((s) => s.activeTenantId);
  const showToast = useToastStore((s) => s.showToast);
  const { colors, isDark } = useAppTheme();
  const { rf } = useResponsiveScale();
  const [segment, setSegment] = useState<CustomersSegment>(
    route.params?.segment ?? 'inbox'
  );

  useEffect(() => {
    if (route.params?.segment) {
      setSegment(route.params.segment);
    }
  }, [route.params?.segment]);

  const botConfigQuery = useQuery({
    queryKey: ['bot-config', activeTenantId],
    queryFn: () => tenantService.getBotConfig(),
    enabled: Boolean(activeTenantId),
    staleTime: 15000
  });

  const aiCloserEnabled = botConfigQuery.data?.aiCloserEnabled ?? true;

  const toggleAutoPilotMutation = useMutation({
    mutationFn: (nextEnabled: boolean) =>
      tenantService.updateBotConfig({ aiCloserEnabled: nextEnabled }),
    onSuccess: (updated) => {
      successPulse();
      queryClient.setQueryData(['bot-config', activeTenantId], updated);
      showToast({
        type: 'success',
        message: updated.aiCloserEnabled
          ? 'AI Auto-Pilot enabled for WhatsApp'
          : 'AI Auto-Pilot paused (manual takeover)'
      });
    },
    onError: (error: Error) => {
      errorPulse();
      showToast({ type: 'error', message: error.message });
    }
  });

  const segments: Array<{ key: CustomersSegment; label: string }> = [
    { key: 'inbox', label: 'WhatsApp Inbox' },
    { key: 'leads', label: 'Leads Pipeline' }
  ];

  return (
    <ScreenWrapper edges={['top']} noPadding>
      <View
        style={[
          styles.headerWrap,
          {
            backgroundColor: colors.surface,
            borderBottomColor: colors.border
          }
        ]}
      >
        <View style={styles.titleRow}>
          <View style={styles.titleLeftRow}>
            {appNav.canGoBack() ? (
              <TouchableOpacity
                activeOpacity={0.75}
                onPress={() => {
                  lightTap();
                  appNav.goBack();
                }}
                style={styles.backIconBtn}
                accessibilityRole="button"
                accessibilityLabel="Back"
              >
                <ArrowLeft size={19} strokeWidth={2.2} color={colors.textPrimary} />
              </TouchableOpacity>
            ) : null}
            <Text
              style={[
                styles.headerTitle,
                { fontSize: rf(20), color: colors.textPrimary }
              ]}
            >
              Inbox
            </Text>
          </View>

          <TouchableOpacity
            activeOpacity={0.8}
            disabled={toggleAutoPilotMutation.isPending || botConfigQuery.isLoading}
            onPress={() => {
              lightTap();
              toggleAutoPilotMutation.mutate(!aiCloserEnabled);
            }}
            style={[
              styles.autoPilotPill,
              {
                backgroundColor: aiCloserEnabled
                  ? isDark
                    ? '#052E16'
                    : DESIGN_TOKENS.statusActiveBg
                  : isDark
                    ? '#27272A'
                    : DESIGN_TOKENS.canvas,
                borderColor: aiCloserEnabled
                  ? isDark
                    ? '#166534'
                    : '#BBF7D0'
                  : colors.border
              }
            ]}
            accessibilityRole="switch"
            accessibilityState={{ checked: aiCloserEnabled }}
            accessibilityLabel="Toggle AI Auto-Pilot"
          >
            {toggleAutoPilotMutation.isPending ? (
              <ActivityIndicator
                size="small"
                color={
                  aiCloserEnabled
                    ? DESIGN_TOKENS.statusActiveText
                    : colors.textSecondary
                }
              />
            ) : (
              <>
                <View
                  style={[
                    styles.pilotDot,
                    {
                      backgroundColor: aiCloserEnabled
                        ? DESIGN_TOKENS.statusActiveDot
                        : colors.textMuted
                    }
                  ]}
                />
                <Bot
                  size={14}
                  strokeWidth={2}
                  color={
                    aiCloserEnabled
                      ? isDark
                        ? '#4ADE80'
                        : DESIGN_TOKENS.statusActiveText
                      : colors.textSecondary
                  }
                />
                <Text
                  style={[
                    styles.pilotText,
                    {
                      fontSize: rf(12),
                      color: aiCloserEnabled
                        ? isDark
                          ? '#4ADE80'
                          : DESIGN_TOKENS.statusActiveText
                        : colors.textSecondary
                    }
                  ]}
                >
                  {aiCloserEnabled ? 'AI Auto-Pilot ON' : 'AI Auto-Pilot OFF'}
                </Text>
              </>
            )}
          </TouchableOpacity>
        </View>

        <View
          style={[
            styles.segmentTrack,
            {
              backgroundColor: isDark ? '#18181B' : DESIGN_TOKENS.canvas,
              borderColor: colors.border
            }
          ]}
        >
          {segments.map((item) => {
            const active = segment === item.key;
            return (
              <TouchableOpacity
                key={item.key}
                activeOpacity={0.82}
                onPress={() => {
                  lightTap();
                  setSegment(item.key);
                }}
                style={[
                  styles.segmentBtn,
                  active && styles.segmentBtnActive
                ]}
                accessibilityRole="tab"
                accessibilityState={{ selected: active }}
              >
                <Text
                  numberOfLines={1}
                  style={[
                    styles.segmentLabel,
                    {
                      fontSize: rf(13),
                      color: active ? '#FFFFFF' : colors.textSecondary
                    }
                  ]}
                >
                  {item.label}
                </Text>
              </TouchableOpacity>
            );
          })}
        </View>
      </View>

      <View style={styles.flexOne}>
        {segment === 'inbox' ? (
          <InboxListScreen embedded />
        ) : (
          <LeadsRadarScreen embedded />
        )}
      </View>
    </ScreenWrapper>
  );
}

const styles = StyleSheet.create({
  flexOne: {
    flex: 1
  },
  headerWrap: {
    paddingHorizontal: 14,
    paddingTop: 10,
    paddingBottom: 10,
    borderBottomWidth: 1,
    gap: 10
  },
  titleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 10
  },
  titleLeftRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8
  },
  backIconBtn: {
    width: 36,
    height: 36,
    borderRadius: 10,
    alignItems: 'center',
    justifyContent: 'center'
  },
  headerTitle: {
    fontFamily: FONT_FAMILY.bold
  },
  autoPilotPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    borderRadius: 999,
    borderWidth: 1,
    paddingHorizontal: 11,
    paddingVertical: 6,
    minHeight: 34
  },
  pilotDot: {
    width: 7,
    height: 7,
    borderRadius: 3.5
  },
  pilotText: {
    fontFamily: FONT_FAMILY.bold
  },
  segmentTrack: {
    flexDirection: 'row',
    borderRadius: 12,
    borderWidth: 1,
    padding: 3,
    gap: 4
  },
  segmentBtn: {
    flex: 1,
    minHeight: 38,
    borderRadius: 9,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 10
  },
  segmentBtnActive: {
    backgroundColor: DESIGN_TOKENS.primary
  },
  segmentLabel: {
    fontFamily: FONT_FAMILY.semibold
  }
});
