import React, { useState } from 'react';
import { FlatList, Text, TouchableOpacity, View } from 'react-native';
import {
  fetchNormalizedIndianContacts,
  type NormalizedContact
} from '../../native/contactsPicker';
import { lightTap } from '../../native/haptics';
import { useToastStore } from '../../store/toastStore';
import { useAppTheme } from '../../theme/useAppTheme';
import type { CaptureLeadPayload, CaptureLeadSource } from '../../types/lead.types';
import { openDeviceSettings } from '../../utils/permissions';
import { stripToTenDigits } from '../../utils/phone';
import { captureLeadSchema } from '../../validations/lead.validation';
import { Button } from '../ui/Button';
import { Input } from '../ui/Input';
import { ModalSheet } from '../ui/ModalSheet';
import { PhoneInput } from '../ui/PhoneInput';

export interface ManualLeadModalProps {
  visible: boolean;
  loading?: boolean;
  onClose: () => void;
  onSubmit: (payload: CaptureLeadPayload) => Promise<void> | void;
}

const SOURCE_OPTIONS: Array<{ value: Extract<CaptureLeadSource, 'CALL' | 'MANUAL'>; label: string }> = [
  { value: 'CALL', label: 'Call' },
  { value: 'MANUAL', label: 'Manual' }
];

export function ManualLeadModal({
  visible,
  loading = false,
  onClose,
  onSubmit
}: ManualLeadModalProps): React.JSX.Element {
  const showToast = useToastStore((s) => s.showToast);
  const { colors, isDark } = useAppTheme();
  const [contactName, setContactName] = useState('');
  const [phoneDigits, setPhoneDigits] = useState('');
  const [notes, setNotes] = useState('');
  const [source, setSource] = useState<'CALL' | 'MANUAL'>('CALL');
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [contacts, setContacts] = useState<NormalizedContact[]>([]);
  const [pickingContact, setPickingContact] = useState(false);

  const resetForm = (): void => {
    setContactName('');
    setPhoneDigits('');
    setNotes('');
    setSource('CALL');
    setErrors({});
    setContacts([]);
    setPickingContact(false);
  };

  const handleClose = (): void => {
    resetForm();
    onClose();
  };

  const handleOpenContacts = async (): Promise<void> => {
    try {
      const list = await fetchNormalizedIndianContacts();
      if (list.length === 0) {
        showToast({ type: 'info', message: 'No Indian mobile contacts found' });
        return;
      }
      setContacts(list);
      setPickingContact(true);
    } catch (error) {
      const msg = error instanceof Error ? error.message : 'Unable to access contacts';
      if (msg === 'CONTACTS_PERMISSION_DENIED_PERMANENTLY') {
        showToast({
          type: 'warning',
          message: 'Enable Contacts permission in device settings'
        });
        await openDeviceSettings();
        return;
      }
      showToast({ type: 'error', message: msg });
    }
  };

  const handleSave = async (): Promise<void> => {
    const parsed = captureLeadSchema.safeParse({
      phone: phoneDigits,
      name: contactName.trim() || undefined,
      notes: notes.trim() || undefined,
      source
    });

    if (!parsed.success) {
      const fieldErrors: Record<string, string> = {};
      for (const issue of parsed.error.issues) {
        const key = String(issue.path[0] ?? 'form');
        fieldErrors[key] = issue.message;
      }
      setErrors(fieldErrors);
      return;
    }

    setErrors({});
    await onSubmit(parsed.data);
    resetForm();
  };

  return (
    <ModalSheet
      visible={visible}
      title={pickingContact ? 'Select Contact' : 'Add / Call Number'}
      onClose={handleClose}
      footer={
        pickingContact ? (
          <Button
            label="Back to Form"
            variant="outline"
            fullWidth
            onPress={() => setPickingContact(false)}
          />
        ) : (
          <Button
            label="Save Number"
            variant="primary"
            fullWidth
            loading={loading}
            onPress={() => void handleSave()}
          />
        )
      }
    >
      {pickingContact ? (
        <FlatList
          data={contacts}
          keyExtractor={(item) => item.id}
          style={{ maxHeight: 320 }}
          renderItem={({ item }) => (
            <TouchableOpacity
              onPress={() => {
                setContactName((prev) => prev || item.name);
                setPhoneDigits(stripToTenDigits(item.phone));
                setPickingContact(false);
              }}
              className="min-h-[52px] justify-center border-b border-border py-2.5"
              accessibilityRole="button"
            >
              <Text className="font-sans-semibold text-sm text-ink">{item.name}</Text>
              <Text className="font-sans text-xs text-secondary">{item.phone}</Text>
            </TouchableOpacity>
          )}
        />
      ) : (
        <View className="gap-3.5">
          <PhoneInput
            label="Phone Number"
            value={phoneDigits}
            onChangeText={setPhoneDigits}
            onPressContacts={() => void handleOpenContacts()}
            error={errors['phone']}
          />

          <View>
            <Text
              style={{ color: colors.textSecondary, marginBottom: 6 }}
              className="font-sans-medium text-xs"
            >
              Source
            </Text>
            <View className="flex-row gap-2">
              {SOURCE_OPTIONS.map((opt) => {
                const active = source === opt.value;
                return (
                  <TouchableOpacity
                    key={opt.value}
                    activeOpacity={0.82}
                    onPress={() => {
                      lightTap();
                      setSource(opt.value);
                    }}
                    style={{
                      flex: 1,
                      minHeight: 40,
                      borderRadius: 999,
                      borderWidth: 1,
                      alignItems: 'center',
                      justifyContent: 'center',
                      backgroundColor: active
                        ? '#0052CC'
                        : isDark
                          ? '#18181B'
                          : '#F8FAFC',
                      borderColor: active ? '#0052CC' : colors.border
                    }}
                    accessibilityRole="button"
                    accessibilityState={{ selected: active }}
                  >
                    <Text
                      style={{
                        color: active ? '#FFFFFF' : colors.textPrimary,
                        fontSize: 13
                      }}
                      className="font-sans-semibold"
                    >
                      {opt.label}
                    </Text>
                  </TouchableOpacity>
                );
              })}
            </View>
          </View>

          <Input
            label="Name (Optional)"
            value={contactName}
            onChangeText={setContactName}
            placeholder="Customer or shop name"
            error={errors['name']}
          />

          <Input
            label="Note (Optional)"
            value={notes}
            onChangeText={setNotes}
            placeholder="e.g. Called for wholesale price list"
            error={errors['notes']}
          />
        </View>
      )}
    </ModalSheet>
  );
}
