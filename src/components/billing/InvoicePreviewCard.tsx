import { Plus } from 'lucide-react-native';
import React, { useMemo, useState } from 'react';
import { ScrollView, Text, TouchableOpacity, View } from 'react-native';
import { COLORS } from '../../config/theme';
import {
  fetchNormalizedIndianContacts,
  type NormalizedContact
} from '../../native/contactsPicker';
import { useToastStore } from '../../store/toastStore';
import type { CreateInvoicePayload, VoiceParseDraft } from '../../types/billing.types';
import { formatPaiseToInr, toBigIntPaise } from '../../utils/currency';
import { openDeviceSettings } from '../../utils/permissions';
import { stripToTenDigits } from '../../utils/phone';
import { createInvoiceSchema } from '../../validations/billing.validation';
import { Button } from '../ui/Button';
import { Input } from '../ui/Input';
import { ModalSheet } from '../ui/ModalSheet';
import { PhoneInput } from '../ui/PhoneInput';
import {
  computeLinePaise,
  LineItemRow,
  type EditableInvoiceLine
} from './LineItemRow';

export interface InvoicePreviewCardProps {
  visible: boolean;
  draft: VoiceParseDraft | null;
  submitting?: boolean;
  onClose: () => void;
  onConfirmSend: (payload: CreateInvoicePayload) => Promise<void> | void;
}

function paiseToEditableRupees(paiseStr: string): string {
  const paise = toBigIntPaise(paiseStr);
  const whole = paise / 100n;
  const rem = paise % 100n;
  if (rem === 0n) {
    return whole.toString();
  }
  return `${whole.toString()}.${rem.toString().padStart(2, '0')}`;
}

export function InvoicePreviewCard({
  visible,
  draft,
  submitting = false,
  onClose,
  onConfirmSend
}: InvoicePreviewCardProps): React.JSX.Element {
  const showToast = useToastStore((s) => s.showToast);

  const [customerName, setCustomerName] = useState(draft?.customer.contactName ?? '');
  const [phoneDigits, setPhoneDigits] = useState(
    draft?.customer.contactPhone ? stripToTenDigits(draft.customer.contactPhone) : ''
  );
  const [dueDate, setDueDate] = useState(draft?.dueDate ?? '');
  const [lines, setLines] = useState<EditableInvoiceLine[]>(() =>
    (draft?.items ?? []).map((item, idx) => ({
      key: `${idx}-${item.itemName}`,
      itemName: item.itemName,
      quantity: String(item.quantity),
      unitPriceRupees: paiseToEditableRupees(item.unitPricePaise),
      taxRateBps: item.taxRateBps
    }))
  );
  const [contacts, setContacts] = useState<NormalizedContact[]>([]);
  const [pickingContact, setPickingContact] = useState(false);

  React.useEffect(() => {
    if (draft) {
      setCustomerName(draft.customer.contactName);
      setPhoneDigits(
        draft.customer.contactPhone ? stripToTenDigits(draft.customer.contactPhone) : ''
      );
      setDueDate(draft.dueDate);
      setLines(
        draft.items.map((item, idx) => ({
          key: `${Date.now()}-${idx}`,
          itemName: item.itemName,
          quantity: String(item.quantity),
          unitPriceRupees: paiseToEditableRupees(item.unitPricePaise),
          taxRateBps: item.taxRateBps
        }))
      );
      setPickingContact(false);
    }
  }, [draft]);

  const totals = useMemo(() => {
    let subtotalPaise = 0n;
    let taxPaise = 0n;
    let totalPaise = 0n;
    for (const line of lines) {
      const computed = computeLinePaise(line);
      subtotalPaise += computed.lineSubtotalPaise;
      taxPaise += computed.lineTaxPaise;
      totalPaise += computed.lineTotalPaise;
    }
    return { subtotalPaise, taxPaise, totalPaise };
  }, [lines]);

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
      const msg = error instanceof Error ? error.message : 'Contacts permission needed';
      if (msg === 'CONTACTS_PERMISSION_DENIED_PERMANENTLY') {
        showToast({ type: 'warning', message: 'Enable Contacts permission in Settings' });
        await openDeviceSettings();
        return;
      }
      showToast({ type: 'error', message: msg });
    }
  };

  const handleConfirm = async (): Promise<void> => {
    if (!draft) {
      return;
    }

    const mappedItems = lines.map((line) => {
      const computed = computeLinePaise(line);
      return {
        itemName: line.itemName.trim(),
        quantity: computed.quantityNum,
        unitPricePaise: computed.unitPricePaise.toString(),
        taxRateBps: line.taxRateBps
      };
    });

    const useMatchedLead =
      Boolean(draft.matchedLeadId) &&
      draft.matchedLead?.contactPhone === `+91${phoneDigits}`;

    const candidatePayload = {
      ...(useMatchedLead && draft.matchedLeadId
        ? { leadId: draft.matchedLeadId }
        : {
            customer: {
              contactName: customerName,
              contactPhone: phoneDigits
            }
          }),
      dueDate,
      items: mappedItems,
      sourceType: 'VOICE_AI' as const,
      rawVoiceTranscript: draft.rawVoiceTranscript,
      sendImmediately: true
    };

    const parsed = createInvoiceSchema.safeParse(candidatePayload);
    if (!parsed.success) {
      const firstIssue = parsed.error.issues[0];
      showToast({
        type: 'error',
        message: firstIssue?.message ?? 'Check invoice fields before sending'
      });
      return;
    }

    await onConfirmSend(parsed.data);
  };

  return (
    <ModalSheet
      visible={visible}
      title={pickingContact ? 'Pick Customer Contact' : 'Review GST Invoice Draft'}
      onClose={onClose}
      footer={
        pickingContact ? (
          <Button
            label="Back to Invoice"
            variant="outline"
            fullWidth
            onPress={() => setPickingContact(false)}
          />
        ) : (
          <Button
            label="Approve & Send on WhatsApp"
            variant="primary"
            size="lg"
            fullWidth
            loading={submitting}
            onPress={() => void handleConfirm()}
          />
        )
      }
    >
      {pickingContact ? (
        <ScrollView style={{ maxHeight: 340 }}>
          {contacts.map((contact) => (
            <TouchableOpacity
              key={contact.id}
              onPress={() => {
                setCustomerName(contact.name);
                setPhoneDigits(stripToTenDigits(contact.phone));
                setPickingContact(false);
              }}
              className="min-h-[52px] justify-center border-b border-border py-2.5"
              accessibilityRole="button"
            >
              <Text className="font-sans-semibold text-sm text-ink">{contact.name}</Text>
              <Text className="font-sans text-xs text-secondary">{contact.phone}</Text>
            </TouchableOpacity>
          ))}
        </ScrollView>
      ) : (
        <ScrollView style={{ maxHeight: 420 }} showsVerticalScrollIndicator={false}>
          {draft?.rawVoiceTranscript ? (
            <View className="mb-3 rounded-2xl border border-jeenu-primary/25 bg-jeenu-mint p-3">
              <Text className="font-sans-semibold text-[11px] text-jeenu-deep">
                VOICE TRANSCRIPT
              </Text>
              <Text className="mt-1 font-sans text-xs text-ink">
                {draft.rawVoiceTranscript}
              </Text>
            </View>
          ) : null}

          <View className="gap-3">
            <Input
              label="Customer Name"
              value={customerName}
              onChangeText={setCustomerName}
              placeholder="Customer or shop name"
            />
            <PhoneInput
              label="Customer WhatsApp Number"
              value={phoneDigits}
              onChangeText={setPhoneDigits}
              onPressContacts={() => void handleOpenContacts()}
            />
            <Input
              label="Due Date (YYYY-MM-DD)"
              value={dueDate}
              onChangeText={setDueDate}
              placeholder="2026-12-31"
            />
          </View>

          <View className="mt-4 flex-row items-center justify-between">
            <Text className="font-heading text-sm text-ink">Line Items</Text>
            <TouchableOpacity
              onPress={() =>
                setLines((prev) => [
                  ...prev,
                  {
                    key: `${Date.now()}-${prev.length}`,
                    itemName: '',
                    quantity: '1',
                    unitPriceRupees: '0',
                    taxRateBps: 1800
                  }
                ])
              }
              className="min-h-[40px] flex-row items-center rounded-lg px-2"
              accessibilityRole="button"
            >
              <Plus size={16} color={COLORS.primary} />
              <Text className="ml-1 font-sans-semibold text-xs text-primary">Add Item</Text>
            </TouchableOpacity>
          </View>

          <View className="mt-2">
            {lines.map((line) => (
              <LineItemRow
                key={line.key}
                item={line}
                canRemove={lines.length > 1}
                onChange={(updated) =>
                  setLines((prev) =>
                    prev.map((item) => (item.key === updated.key ? updated : item))
                  )
                }
                onRemove={() =>
                  setLines((prev) => prev.filter((item) => item.key !== line.key))
                }
              />
            ))}
          </View>

          <View className="mt-2 rounded-xl border border-border bg-canvas p-3.5">
            <View className="flex-row justify-between">
              <Text className="font-sans text-xs text-secondary">Subtotal</Text>
              <Text className="font-sans-medium text-xs text-ink">
                {formatPaiseToInr(totals.subtotalPaise, { alwaysShowPaise: true })}
              </Text>
            </View>
            <View className="mt-1.5 flex-row justify-between">
              <Text className="font-sans text-xs text-secondary">GST Tax</Text>
              <Text className="font-sans-medium text-xs text-ink">
                {formatPaiseToInr(totals.taxPaise, { alwaysShowPaise: true })}
              </Text>
            </View>
            <View className="mt-2.5 flex-row justify-between border-t border-border pt-2.5">
              <Text className="font-heading text-sm text-ink">Grand Total</Text>
              <Text className="font-heading-bold text-base text-primary">
                {formatPaiseToInr(totals.totalPaise, { alwaysShowPaise: true })}
              </Text>
            </View>
          </View>
        </ScrollView>
      )}
    </ModalSheet>
  );
}
