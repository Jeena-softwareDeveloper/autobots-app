import {
  ArrowUpRight,
  CheckCircle2,
  Edit3,
  FileText,
  Zap
} from 'lucide-react-native';
import React, { useState } from 'react';
import {
  ActivityIndicator,
  Image,
  Linking,
  Pressable,
  StyleSheet,
  Text,
  View
} from 'react-native';
import { errorPulse, lightTap, successPulse } from '../../native/haptics';
import { jeenuService } from '../../services/jeenuService';
import { useToastStore } from '../../store/toastStore';
import { useResponsiveScale } from '../../theme/responsive';
import { CARD_ELEVATION, DESIGN_TOKENS } from '../../theme/tokens';
import { FONT_FAMILY } from '../../theme/typography';
import { useAppTheme } from '../../theme/useAppTheme';

import type { InvalidateScreenTarget } from '../../types/jeenu.types';

export interface ActionPreviewCardProps {
  pendingActionId?: string | null;
  initiallyExecuted?: boolean;
  appKey: string;
  displayName: string;
  logoUrl?: string | null;
  actionKey: string;
  actionName: string;
  summaryTitle?: string;
  inputs: Record<string, unknown>;
  initialResult?: Record<string, unknown> | null;
  onEditPrompt?: (prompt: string) => void;
  onMutationComplete?: (invalidateScreens?: InvalidateScreenTarget[]) => void;
  onExecuted?: (pendingActionId: string) => void;
}

function formatInputLabel(rawKey: string): string {
  return rawKey
    .replace(/([a-z])([A-Z])/g, '$1 $2')
    .replace(/[_-]+/g, ' ')
    .replace(/\b\w/g, (c) => c.toUpperCase());
}

function formatInputValue(val: unknown): string {
  if (val === null || val === undefined) {
    return '';
  }
  if (typeof val === 'boolean') {
    return val ? 'Yes' : 'No';
  }
  if (typeof val === 'number') {
    return String(val);
  }
  if (typeof val === 'string') {
    return val;
  }
  if (Array.isArray(val)) {
    return val.map((item) => formatInputValue(item)).filter(Boolean).join(', ');
  }
  if (typeof val === 'object') {
    const rec = val as Record<string, unknown>;
    if (typeof rec['fileName'] === 'string') {
      return rec['fileName'];
    }
    return JSON.stringify(val);
  }
  return String(val);
}

export function ActionPreviewCard({
  pendingActionId,
  initiallyExecuted = false,
  appKey,
  displayName,
  logoUrl,
  actionKey,
  actionName,
  summaryTitle,
  inputs,
  initialResult = null,
  onEditPrompt,
  onMutationComplete,
  onExecuted
}: ActionPreviewCardProps): React.JSX.Element {
  const { colors, isDark } = useAppTheme();
  const { rf } = useResponsiveScale();
  const showToast = useToastStore((s) => s.showToast);

  const [busy, setBusy] = useState(false);
  const [executed, setExecuted] = useState(initiallyExecuted);
  const [resultData, setResultData] = useState<Record<string, unknown> | null>(initialResult);

  const softBlueBg = isDark ? '#172554' : '#EFF6FF';
  const softGreenBg = isDark ? '#14532D' : '#DCFCE7';
  const softGreenText = isDark ? '#86EFAC' : '#15803D';
  const softAmberBg = isDark ? '#451A03' : '#FEF3C7';
  const softAmberText = isDark ? '#FCD34D' : '#B45309';

  const displayEntries = Object.entries(inputs)
    .filter(([k, v]) => {
      if (v === undefined || v === null || v === '') {
        return false;
      }
      if (/secret|token|password|api_?key/i.test(k)) {
        return false;
      }
      return true;
    })
    .slice(0, 12);

  const resultUrl =
    resultData && typeof resultData['adsManagerUrl'] === 'string'
      ? resultData['adsManagerUrl']
      : resultData && typeof resultData['url'] === 'string'
        ? resultData['url']
        : resultData && typeof resultData['spreadsheetUrl'] === 'string'
          ? resultData['spreadsheetUrl']
          : null;

  const resultNote =
    resultData && typeof resultData['note'] === 'string'
      ? resultData['note']
      : resultData && typeof resultData['id'] === 'string'
        ? `Reference ID: ${resultData['id']}`
        : resultData && typeof resultData['campaignId'] === 'string'
          ? `Campaign ID: ${resultData['campaignId']}`
          : null;

  const handleApprove = async (): Promise<void> => {
    if (!pendingActionId || busy || executed) {
      return;
    }
    lightTap();
    setBusy(true);
    try {
      const res = await jeenuService.approveAction({
        pendingActionId,
        decision: 'APPROVE'
      });
      setExecuted(true);
      if (pendingActionId) {
        onExecuted?.(pendingActionId);
      }
      if (res.result) {
        setResultData(res.result);
      }
      successPulse();
      onMutationComplete?.(res.invalidateScreens);
      showToast({
        type: 'success',
        message: `${displayName}: ${actionName} executed!`
      });
    } catch (error) {
      errorPulse();
      showToast({
        type: 'error',
        message: error instanceof Error ? error.message : 'Failed to execute action'
      });
    } finally {
      setBusy(false);
    }
  };

  return (
    <View
      style={[
        CARD_ELEVATION,
        styles.card,
        {
          backgroundColor: colors.surface,
          borderColor: colors.border
        }
      ]}
    >
      <View style={styles.headerRow}>
        <View style={[styles.iconWrap, { backgroundColor: softBlueBg }]}>
          {logoUrl ? (
            <Image source={{ uri: logoUrl }} style={styles.logoImg} resizeMode="contain" />
          ) : (
            <Zap size={18} strokeWidth={2.1} color={isDark ? '#60A5FA' : DESIGN_TOKENS.primary} />
          )}
        </View>
        <View style={styles.flexOne}>
          <Text
            numberOfLines={1}
            style={[styles.titleText, { fontSize: rf(15), color: colors.textPrimary }]}
          >
            {displayName}
          </Text>
          <Text
            numberOfLines={1}
            style={[styles.subText, { fontSize: rf(12.2), color: colors.textSecondary }]}
          >
            {summaryTitle || actionName}
          </Text>
        </View>
        <View
          style={[
            styles.statusBadge,
            { backgroundColor: executed ? softGreenBg : softAmberBg }
          ]}
        >
          <Text
            style={[
              styles.statusText,
              { color: executed ? softGreenText : softAmberText }
            ]}
          >
            {executed ? 'Executed' : 'Approval Needed'}
          </Text>
        </View>
      </View>

      {displayEntries.length > 0 ? (
        <View
          style={[
            styles.paramsBox,
            {
              backgroundColor: isDark ? colors.elevated : '#F8FAFC',
              borderColor: colors.border
            }
          ]}
        >
          {displayEntries.map(([key, value]) => {
            const isFile =
              key.toLowerCase().includes('media') ||
              key.toLowerCase().includes('file') ||
              key.toLowerCase().includes('attachment');
            return (
              <View key={key} style={styles.paramRow}>
                <Text
                  style={[
                    styles.paramKey,
                    { fontSize: rf(12), color: colors.textMuted }
                  ]}
                >
                  {formatInputLabel(key)}:
                </Text>
                <View style={styles.paramValWrap}>
                  {isFile ? (
                    <FileText size={13} color={colors.textSecondary} />
                  ) : null}
                  <Text
                    numberOfLines={3}
                    style={[
                      styles.paramVal,
                      { fontSize: rf(12.4), color: colors.textPrimary }
                    ]}
                  >
                    {formatInputValue(value)}
                  </Text>
                </View>
              </View>
            );
          })}
        </View>
      ) : null}

      {resultNote ? (
        <Text style={[styles.resultNote, { fontSize: rf(12), color: colors.textSecondary }]}>
          {resultNote}
        </Text>
      ) : null}

      <View style={styles.actionsRow}>
        {onEditPrompt && !executed ? (
          <Pressable
            onPress={() => {
              lightTap();
              onEditPrompt(
                `Edit ${displayName} (${appKey}.${actionKey}) before executing: adjust inputs`
              );
            }}
            style={[
              styles.editBtn,
              {
                backgroundColor: isDark ? '#18181B' : '#F8FAFC',
                borderColor: colors.border
              }
            ]}
            accessibilityRole="button"
          >
            <Edit3 size={14} strokeWidth={2} color={colors.textPrimary} />
            <Text style={[styles.btnText, { fontSize: rf(13.2), color: colors.textPrimary }]}>
              Edit
            </Text>
          </Pressable>
        ) : null}

        {!executed && pendingActionId ? (
          <Pressable
            onPress={() => void handleApprove()}
            disabled={busy}
            style={[styles.approveBtn, { backgroundColor: DESIGN_TOKENS.primary }]}
            accessibilityRole="button"
          >
            {busy ? (
              <ActivityIndicator size="small" color="#FFFFFF" />
            ) : (
              <>
                <CheckCircle2 size={15} strokeWidth={2.2} color="#FFFFFF" />
                <Text style={[styles.btnText, { fontSize: rf(13.5), color: '#FFFFFF' }]}>
                  Approve & Execute
                </Text>
              </>
            )}
          </Pressable>
        ) : resultUrl ? (
          <Pressable
            onPress={() => {
              lightTap();
              void Linking.openURL(resultUrl);
            }}
            style={[styles.approveBtn, { backgroundColor: '#16A34A' }]}
            accessibilityRole="button"
          >
            <Text style={[styles.btnText, { fontSize: rf(13.5), color: '#FFFFFF' }]}>
              Open Result
            </Text>
            <ArrowUpRight size={15} strokeWidth={2.2} color="#FFFFFF" />
          </Pressable>
        ) : executed ? (
          <View style={[styles.doneBanner, { backgroundColor: softGreenBg }]}>
            <CheckCircle2 size={15} strokeWidth={2.2} color={softGreenText} />
            <Text style={[styles.btnText, { fontSize: rf(13), color: softGreenText }]}>
              Completed in {displayName}
            </Text>
          </View>
        ) : null}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  flexOne: {
    flex: 1
  },
  card: {
    marginTop: 6,
    borderRadius: 16,
    borderWidth: 1,
    padding: 14,
    gap: 12
  },
  headerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10
  },
  iconWrap: {
    width: 38,
    height: 38,
    borderRadius: 10,
    alignItems: 'center',
    justifyContent: 'center',
    flexShrink: 0
  },
  logoImg: {
    width: 24,
    height: 24
  },
  titleText: {
    fontFamily: FONT_FAMILY.bold,
    fontWeight: '700'
  },
  subText: {
    fontFamily: FONT_FAMILY.regular,
    marginTop: 1
  },
  statusBadge: {
    borderRadius: 999,
    paddingHorizontal: 9,
    paddingVertical: 4
  },
  statusText: {
    fontFamily: FONT_FAMILY.bold,
    fontSize: 11.2
  },
  paramsBox: {
    borderRadius: 12,
    borderWidth: 1,
    padding: 10,
    gap: 6
  },
  paramRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 8
  },
  paramKey: {
    fontFamily: FONT_FAMILY.semibold,
    minWidth: 92
  },
  paramValWrap: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5
  },
  paramVal: {
    flex: 1,
    fontFamily: FONT_FAMILY.medium
  },
  resultNote: {
    fontFamily: FONT_FAMILY.regular,
    lineHeight: 17
  },
  actionsRow: {
    flexDirection: 'row',
    gap: 10
  },
  editBtn: {
    minHeight: 42,
    borderRadius: 12,
    borderWidth: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    paddingHorizontal: 16
  },
  approveBtn: {
    flex: 1,
    minHeight: 42,
    borderRadius: 12,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 7,
    paddingHorizontal: 14
  },
  doneBanner: {
    flex: 1,
    minHeight: 40,
    borderRadius: 12,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    paddingHorizontal: 12
  },
  btnText: {
    fontFamily: FONT_FAMILY.bold
  }
});
