import { Bell, MessageSquare, Receipt, ShieldCheck } from 'lucide-react-native';
import React, { useMemo } from 'react';
import {
  ActivityIndicator,
  StyleSheet,
  Text,
  TouchableOpacity,
  View
} from 'react-native';
import { lightTap } from '../../native/haptics';
import { useResponsiveScale } from '../../theme/responsive';
import { DESIGN_TOKENS } from '../../theme/tokens';
import { FONT_FAMILY } from '../../theme/typography';
import { useAppTheme } from '../../theme/useAppTheme';
import type {
  ActivityMovementItem,
  ActivityMovementTarget
} from '../../types/activities.types';
import type { JeenuTasksHubPendingApproval } from '../../types/jeenu.types';
import { formatTimeAgoOrClock } from '../../utils/date';
import { ModalSheet } from '../ui/ModalSheet';

export interface NotificationsSheetProps {
  visible: boolean;
  onClose: () => void;
  loading?: boolean;
  movements: ActivityMovementItem[];
  pendingApprovals: JeenuTasksHubPendingApproval[];
  waitingChatsCount: number;
  dueInvoicesCount: number;
  onPressMovement: (target: ActivityMovementTarget) => void;
  onPressWaitingChats: () => void;
  onPressDues: () => void;
  onPressApproval: (item: JeenuTasksHubPendingApproval) => void;
  onOpenLiveActivities: () => void;
}

type NotifRow = {
  id: string;
  title: string;
  subtitle: string;
  timeLabel: string;
  kind: 'movement' | 'approval' | 'chats' | 'dues';
  onPress: () => void;
};

export function NotificationsSheet({
  visible,
  onClose,
  loading = false,
  movements,
  pendingApprovals,
  waitingChatsCount,
  dueInvoicesCount,
  onPressMovement,
  onPressWaitingChats,
  onPressDues,
  onPressApproval,
  onOpenLiveActivities
}: NotificationsSheetProps): React.JSX.Element {
  const { colors, isDark } = useAppTheme();
  const { rf } = useResponsiveScale();

  const rows = useMemo<NotifRow[]>(() => {
    const next: NotifRow[] = [];

    if (waitingChatsCount > 0) {
      next.push({
        id: 'summary-waiting-chats',
        title:
          waitingChatsCount === 1
            ? '1 unread chat waiting'
            : `${waitingChatsCount} unread chats waiting`,
        subtitle: 'Open inbox to reply',
        timeLabel: 'Now',
        kind: 'chats',
        onPress: onPressWaitingChats
      });
    }

    if (dueInvoicesCount > 0) {
      next.push({
        id: 'summary-dues',
        title:
          dueInvoicesCount === 1
            ? '1 invoice needs recovery'
            : `${dueInvoicesCount} invoices need recovery`,
        subtitle: 'Review pending dues',
        timeLabel: 'Now',
        kind: 'dues',
        onPress: onPressDues
      });
    }

    for (const item of pendingApprovals) {
      next.push({
        id: `approval-${item.id}`,
        title: item.summaryTitle?.trim() || item.actionName,
        subtitle: `${item.displayName} · needs your approval`,
        timeLabel: formatTimeAgoOrClock(item.createdAt),
        kind: 'approval',
        onPress: () => onPressApproval(item)
      });
    }

    for (const item of movements) {
      next.push({
        id: `movement-${item.id}`,
        title: item.title,
        subtitle: item.description,
        timeLabel: formatTimeAgoOrClock(item.timestampIso),
        kind: 'movement',
        onPress: () => onPressMovement(item.target)
      });
    }

    return next;
  }, [
    dueInvoicesCount,
    movements,
    onPressApproval,
    onPressDues,
    onPressMovement,
    onPressWaitingChats,
    pendingApprovals,
    waitingChatsCount
  ]);

  const renderIcon = (kind: NotifRow['kind']): React.JSX.Element => {
    if (kind === 'chats') {
      return (
        <MessageSquare
          size={17}
          strokeWidth={2.1}
          color={isDark ? '#93C5FD' : '#2563EB'}
        />
      );
    }
    if (kind === 'dues') {
      return (
        <Receipt
          size={17}
          strokeWidth={2.1}
          color={isDark ? '#FB923C' : '#EA580C'}
        />
      );
    }
    if (kind === 'approval') {
      return (
        <ShieldCheck
          size={17}
          strokeWidth={2.1}
          color={isDark ? '#4ADE80' : '#16A34A'}
        />
      );
    }
    return (
      <Bell
        size={17}
        strokeWidth={2.1}
        color={isDark ? '#FCD34D' : '#D97706'}
      />
    );
  };

  const iconBg = (kind: NotifRow['kind']): string => {
    if (kind === 'chats') return isDark ? '#1E3A8A' : '#EFF6FF';
    if (kind === 'dues') return isDark ? '#431407' : '#FFF7ED';
    if (kind === 'approval') return isDark ? '#052E16' : '#ECFDF5';
    return isDark ? '#451A03' : '#FFFBEB';
  };

  return (
    <ModalSheet visible={visible} title="Notifications" onClose={onClose}>
      <View style={styles.list}>
        {loading && rows.length === 0 ? (
          <View
            style={[
              styles.emptyCard,
              {
                backgroundColor: isDark ? colors.elevated : '#F8FAFC',
                borderColor: colors.border
              }
            ]}
          >
            <ActivityIndicator size="small" color={DESIGN_TOKENS.primary} />
            <Text
              style={[
                styles.emptyText,
                { fontSize: rf(13.5), color: colors.textSecondary }
              ]}
            >
              Loading notifications...
            </Text>
          </View>
        ) : rows.length === 0 ? (
          <View
            style={[
              styles.emptyCard,
              {
                backgroundColor: isDark ? colors.elevated : '#F8FAFC',
                borderColor: colors.border
              }
            ]}
          >
            <Bell size={22} strokeWidth={2} color={colors.textMuted} />
            <Text
              style={[
                styles.emptyText,
                { fontSize: rf(13.5), color: colors.textSecondary }
              ]}
            >
              No new notifications yet. Live bot activity and approvals will
              show up here.
            </Text>
          </View>
        ) : (
          rows.map((row) => (
            <TouchableOpacity
              key={row.id}
              activeOpacity={0.82}
              onPress={() => {
                lightTap();
                row.onPress();
              }}
              style={[
                styles.row,
                {
                  backgroundColor: isDark ? colors.elevated : '#F8FAFC',
                  borderColor: colors.border
                }
              ]}
              accessibilityRole="button"
            >
              <View style={[styles.iconCircle, { backgroundColor: iconBg(row.kind) }]}>
                {renderIcon(row.kind)}
              </View>
              <View style={styles.rowBody}>
                <View style={styles.rowTop}>
                  <Text
                    numberOfLines={1}
                    style={[
                      styles.rowTitle,
                      { fontSize: rf(14), color: colors.textPrimary }
                    ]}
                  >
                    {row.title}
                  </Text>
                  <Text
                    style={[
                      styles.rowTime,
                      { fontSize: rf(11.5), color: colors.textMuted }
                    ]}
                  >
                    {row.timeLabel}
                  </Text>
                </View>
                <Text
                  numberOfLines={2}
                  style={[
                    styles.rowSub,
                    { fontSize: rf(12.5), color: colors.textSecondary }
                  ]}
                >
                  {row.subtitle}
                </Text>
              </View>
            </TouchableOpacity>
          ))
        )}

        <TouchableOpacity
          activeOpacity={0.8}
          onPress={() => {
            lightTap();
            onOpenLiveActivities();
          }}
          style={[
            styles.footerBtn,
            { borderColor: colors.border, backgroundColor: colors.surface }
          ]}
          accessibilityRole="button"
        >
          <Text
            style={[
              styles.footerBtnText,
              { fontSize: rf(13), color: DESIGN_TOKENS.primary }
            ]}
          >
            Open Live Activities
          </Text>
        </TouchableOpacity>
      </View>
    </ModalSheet>
  );
}

const styles = StyleSheet.create({
  list: {
    gap: 10
  },
  emptyCard: {
    borderRadius: 14,
    borderWidth: 1,
    paddingVertical: 22,
    paddingHorizontal: 16,
    alignItems: 'center',
    gap: 10
  },
  emptyText: {
    textAlign: 'center',
    fontFamily: FONT_FAMILY.medium
  },
  row: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 12,
    borderRadius: 14,
    borderWidth: 1,
    padding: 12
  },
  iconCircle: {
    width: 36,
    height: 36,
    borderRadius: 18,
    alignItems: 'center',
    justifyContent: 'center'
  },
  rowBody: {
    flex: 1,
    gap: 3
  },
  rowTop: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 8
  },
  rowTitle: {
    flex: 1,
    fontFamily: FONT_FAMILY.bold,
    fontWeight: '700'
  },
  rowTime: {
    fontFamily: FONT_FAMILY.medium,
    flexShrink: 0
  },
  rowSub: {
    fontFamily: FONT_FAMILY.regular,
    lineHeight: 18
  },
  footerBtn: {
    marginTop: 4,
    borderRadius: 12,
    borderWidth: 1,
    paddingVertical: 11,
    alignItems: 'center',
    justifyContent: 'center'
  },
  footerBtnText: {
    fontFamily: FONT_FAMILY.bold
  }
});
