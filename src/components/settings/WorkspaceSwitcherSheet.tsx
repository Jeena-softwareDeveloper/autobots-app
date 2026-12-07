import { Building2, Check, Plus } from 'lucide-react-native';
import React from 'react';
import { ScrollView, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { lightTap } from '../../native/haptics';
import { useTenantStore } from '../../store/tenantStore';
import { useResponsiveScale } from '../../theme/responsive';
import { FONT_FAMILY } from '../../theme/typography';
import { useAppTheme } from '../../theme/useAppTheme';
import { Button } from '../ui/Button';
import { ModalSheet } from '../ui/ModalSheet';
import { StatusPill } from '../ui/StatusPill';

export interface WorkspaceSwitcherSheetProps {
  visible: boolean;
  onClose: () => void;
  onCreateNew?: () => void;
}

export function WorkspaceSwitcherSheet({
  visible,
  onClose,
  onCreateNew
}: WorkspaceSwitcherSheetProps): React.JSX.Element {
  const tenants = useTenantStore((s) => s.tenants);
  const activeTenantId = useTenantStore((s) => s.activeTenantId);
  const selectTenant = useTenantStore((s) => s.selectTenant);
  const { colors, isDark } = useAppTheme();
  const { rf } = useResponsiveScale();

  return (
    <ModalSheet
      visible={visible}
      title="Switch Business"
      onClose={onClose}
      footer={
        onCreateNew ? (
          <Button
            label="Add New Business"
            variant="outline"
            fullWidth
            leftIcon={<Plus size={16} color="#0052CC" />}
            onPress={() => {
              onClose();
              onCreateNew();
            }}
          />
        ) : undefined
      }
    >
      <ScrollView style={styles.listScroll} showsVerticalScrollIndicator={false}>
        <View style={styles.listWrap}>
          {tenants.map((tenant) => {
            const isActive = tenant.id === activeTenantId;
            return (
              <TouchableOpacity
                key={tenant.id}
                onPress={() => {
                  lightTap();
                  void selectTenant(tenant.id);
                  onClose();
                }}
                activeOpacity={0.78}
                style={[
                  styles.tenantRow,
                  {
                    backgroundColor: isActive
                      ? isDark
                        ? '#1E293B'
                        : '#EFF6FF'
                      : colors.canvas,
                    borderColor: isActive
                      ? isDark
                        ? '#3B82F6'
                        : '#93C5FD'
                      : isDark
                        ? '#27272A'
                        : '#E2E8F0'
                  }
                ]}
                accessibilityRole="button"
              >
                <View style={styles.rowLeft}>
                  <View
                    style={[
                      styles.iconTile,
                      {
                        backgroundColor: isDark ? '#18181B' : '#FFFFFF'
                      }
                    ]}
                  >
                    <Building2 size={18} strokeWidth={2} color="#0052CC" />
                  </View>
                  <View style={styles.textWrap}>
                    <Text
                      numberOfLines={1}
                      style={[
                        styles.businessName,
                        { fontSize: rf(15), color: colors.textPrimary }
                      ]}
                    >
                      {tenant.businessName}
                    </Text>
                    <Text
                      numberOfLines={1}
                      style={[styles.metaText, { fontSize: rf(12.5) }]}
                    >
                      {tenant.businessCategory} · {tenant.role}
                    </Text>
                  </View>
                </View>

                <View style={styles.rowRight}>
                  <StatusPill status={tenant.planStatus} />
                  {isActive ? (
                    <Check size={18} strokeWidth={2.4} color="#0052CC" />
                  ) : null}
                </View>
              </TouchableOpacity>
            );
          })}
        </View>
      </ScrollView>
    </ModalSheet>
  );
}

const styles = StyleSheet.create({
  listScroll: {
    maxHeight: 340
  },
  listWrap: {
    gap: 10
  },
  tenantRow: {
    minHeight: 62,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    borderRadius: 14,
    borderWidth: 1,
    paddingHorizontal: 14,
    paddingVertical: 12,
    gap: 10
  },
  rowLeft: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12
  },
  iconTile: {
    width: 36,
    height: 36,
    borderRadius: 10,
    alignItems: 'center',
    justifyContent: 'center',
    flexShrink: 0
  },
  textWrap: {
    flex: 1
  },
  businessName: {
    fontFamily: FONT_FAMILY.semibold
  },
  metaText: {
    marginTop: 2,
    fontFamily: FONT_FAMILY.regular,
    color: '#64748B'
  },
  rowRight: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    flexShrink: 0
  }
});
