import { Check, Plus } from 'lucide-react-native';
import React from 'react';
import { ScrollView, Text, TouchableOpacity, View } from 'react-native';
import { COLORS } from '../../config/theme';
import { lightTap } from '../../native/haptics';
import { useTenantStore } from '../../store/tenantStore';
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

  return (
    <ModalSheet
      visible={visible}
      title="Switch Business Workspace"
      onClose={onClose}
      footer={
        onCreateNew ? (
          <Button
            label="Add New Business"
            variant="outline"
            fullWidth
            leftIcon={<Plus size={16} color={COLORS.primary} />}
            onPress={() => {
              onClose();
              onCreateNew();
            }}
          />
        ) : undefined
      }
    >
      <ScrollView style={{ maxHeight: 340 }}>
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
              activeOpacity={0.8}
              className={`mb-2.5 min-h-[56px] flex-row items-center justify-between rounded-2xl border p-3.5 ${
                isActive ? 'border-jeenu-primary bg-jeenu-mint/60' : 'border-border bg-surface'
              }`}
              accessibilityRole="button"
            >
              <View className="flex-1 pr-3">
                <Text className="font-heading text-sm text-ink">
                  {tenant.businessName}
                </Text>
                <Text className="mt-0.5 font-sans text-xs text-secondary">
                  {tenant.businessCategory} • {tenant.role}
                </Text>
              </View>
              <View className="flex-row items-center gap-2">
                <StatusPill status={tenant.planStatus} />
                {isActive ? <Check size={18} color={COLORS.primary} /> : null}
              </View>
            </TouchableOpacity>
          );
        })}
      </ScrollView>
    </ModalSheet>
  );
}
