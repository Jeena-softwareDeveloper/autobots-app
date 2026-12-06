import React, { useState } from 'react';
import { FlatList, Text, TouchableOpacity, View } from 'react-native';
import {
  fetchNormalizedIndianContacts,
  type NormalizedContact
} from '../../native/contactsPicker';
import { useToastStore } from '../../store/toastStore';
import type { CreateLeadPayload } from '../../types/lead.types';
import { openDeviceSettings } from '../../utils/permissions';
import { stripToTenDigits } from '../../utils/phone';
import { createLeadSchema } from '../../validations/lead.validation';
import { Button } from '../ui/Button';
import { Input } from '../ui/Input';
import { ModalSheet } from '../ui/ModalSheet';
import { PhoneInput } from '../ui/PhoneInput';

export interface ManualLeadModalProps {
  visible: boolean;
  loading?: boolean;
  onClose: () => void;
  onSubmit: (payload: CreateLeadPayload) => Promise<void> | void;
}

export function ManualLeadModal({
  visible,
  loading = false,
  onClose,
  onSubmit
}: ManualLeadModalProps): React.JSX.Element {
  const showToast = useToastStore((s) => s.showToast);
  const [contactName, setContactName] = useState('');
  const [phoneDigits, setPhoneDigits] = useState('');
  const [companyName, setCompanyName] = useState('');
  const [city, setCity] = useState('');
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [contacts, setContacts] = useState<NormalizedContact[]>([]);
  const [pickingContact, setPickingContact] = useState(false);

  const resetForm = (): void => {
    setContactName('');
    setPhoneDigits('');
    setCompanyName('');
    setCity('');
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
    const parsed = createLeadSchema.safeParse({
      contactName,
      contactPhone: phoneDigits,
      companyName: companyName.trim() || undefined,
      city: city.trim() || undefined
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
      title={pickingContact ? 'Select Contact' : 'Add Manual Lead'}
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
            label="Save Lead"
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
          <Input
            label="Customer Name"
            value={contactName}
            onChangeText={setContactName}
            placeholder="Business or contact name"
            error={errors['contactName']}
          />
          <PhoneInput
            label="WhatsApp / Mobile Number"
            value={phoneDigits}
            onChangeText={setPhoneDigits}
            onPressContacts={() => void handleOpenContacts()}
            error={errors['contactPhone']}
          />
          <Input
            label="Company Name (Optional)"
            value={companyName}
            onChangeText={setCompanyName}
            placeholder="Shop or company name"
            error={errors['companyName']}
          />
          <Input
            label="City / Town (Optional)"
            value={city}
            onChangeText={setCity}
            placeholder="e.g. Madurai"
            error={errors['city']}
          />
        </View>
      )}
    </ModalSheet>
  );
}
