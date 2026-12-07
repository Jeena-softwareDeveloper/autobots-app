import { useNavigation } from '@react-navigation/native';
import type { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { ArrowLeft } from 'lucide-react-native';
import React, { useState } from 'react';
import { StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { ScreenWrapper } from '../../components/layout/ScreenWrapper';
import { lightTap } from '../../native/haptics';
import type { AppStackParamList } from '../../navigation/navigationTypes';
import { useResponsiveScale } from '../../theme/responsive';
import { DESIGN_TOKENS } from '../../theme/tokens';
import { FONT_FAMILY } from '../../theme/typography';
import { useAppTheme } from '../../theme/useAppTheme';
import { InboxListScreen } from '../inbox/InboxListScreen';
import { LeadsRadarScreen } from '../leads/LeadsRadarScreen';
import { MoneyScreen } from '../money/MoneyScreen';

type HubSection = 'inbox' | 'leads' | 'business';

export function BusinessInboxScreen(): React.JSX.Element {
  const navigation = useNavigation<NativeStackNavigationProp<AppStackParamList>>();
  const { colors, isDark } = useAppTheme();
  const { rf } = useResponsiveScale();
  const [section, setSection] = useState<HubSection>('inbox');

  const tabs: Array<{ key: HubSection; label: string }> = [
    { key: 'inbox', label: 'Inbox' },
    { key: 'leads', label: 'Leads' },
    { key: 'business', label: 'Business' }
  ];

  return (
    <ScreenWrapper edges={['top', 'bottom']} noPadding>
      <View
        style={[
          styles.headerWrap,
          {
            backgroundColor: colors.surface,
            borderBottomColor: colors.border
          }
        ]}
      >
        <View style={styles.topBar}>
          <TouchableOpacity
            activeOpacity={0.75}
            hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}
            onPress={() => {
              lightTap();
              navigation.goBack();
            }}
            style={styles.backBtn}
            accessibilityRole="button"
            accessibilityLabel="Back to Jeenu AI"
          >
            <ArrowLeft size={20} strokeWidth={2.2} color={colors.textPrimary} />
          </TouchableOpacity>
          <Text
            style={[
              styles.headerTitle,
              { fontSize: rf(17.5), color: colors.textPrimary }
            ]}
          >
            Business &amp; Inbox
          </Text>
          <View style={styles.backBtn} />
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
          {tabs.map((item) => {
            const active = section === item.key;
            return (
              <TouchableOpacity
                key={item.key}
                activeOpacity={0.82}
                onPress={() => {
                  lightTap();
                  setSection(item.key);
                }}
                style={[styles.segmentBtn, active && styles.segmentBtnActive]}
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
        {section === 'inbox' ? (
          <InboxListScreen embedded />
        ) : section === 'leads' ? (
          <LeadsRadarScreen embedded />
        ) : (
          <MoneyScreen embeddedHub />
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
    paddingTop: 8,
    paddingBottom: 10,
    borderBottomWidth: 1,
    gap: 10
  },
  topBar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between'
  },
  backBtn: {
    width: 38,
    height: 38,
    borderRadius: 10,
    alignItems: 'center',
    justifyContent: 'center'
  },
  headerTitle: {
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
    minHeight: 36,
    borderRadius: 9,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 8
  },
  segmentBtnActive: {
    backgroundColor: DESIGN_TOKENS.primary
  },
  segmentLabel: {
    fontFamily: FONT_FAMILY.semibold
  }
});
