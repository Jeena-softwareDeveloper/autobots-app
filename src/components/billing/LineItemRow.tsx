import { Trash2 } from 'lucide-react-native';
import React from 'react';
import { Text, TextInput, TouchableOpacity, View } from 'react-native';
import { COLORS } from '../../config/theme';
import { formatPaiseToInr, parseRupeesToPaise, toBigIntPaise } from '../../utils/currency';

export interface EditableInvoiceLine {
  key: string;
  itemName: string;
  quantity: string;
  unitPriceRupees: string;
  taxRateBps: number;
}

export interface LineItemRowProps {
  item: EditableInvoiceLine;
  canRemove: boolean;
  onChange: (updated: EditableInvoiceLine) => void;
  onRemove: () => void;
}

export function computeLinePaise(item: EditableInvoiceLine): {
  unitPricePaise: bigint;
  lineSubtotalPaise: bigint;
  lineTaxPaise: bigint;
  lineTotalPaise: bigint;
  quantityNum: number;
} {
  const parsedQty = Number.parseFloat(item.quantity);
  const safeQty = Number.isFinite(parsedQty) && parsedQty > 0 ? parsedQty : 0;
  const quantityCenti = BigInt(Math.round(safeQty * 100));
  const unitPricePaise = parseRupeesToPaise(item.unitPriceRupees);
  const lineSubtotalPaise = (unitPricePaise * quantityCenti + 50n) / 100n;
  const lineTaxPaise =
    (lineSubtotalPaise * toBigIntPaise(item.taxRateBps) + 5000n) / 10000n;

  return {
    unitPricePaise,
    lineSubtotalPaise,
    lineTaxPaise,
    lineTotalPaise: lineSubtotalPaise + lineTaxPaise,
    quantityNum: safeQty
  };
}

export function LineItemRow({
  item,
  canRemove,
  onChange,
  onRemove
}: LineItemRowProps): React.JSX.Element {
  const computed = computeLinePaise(item);

  return (
    <View className="mb-3 rounded-xl border border-border bg-canvas p-3">
      <View className="flex-row items-center justify-between">
        <TextInput
          value={item.itemName}
          onChangeText={(text) => onChange({ ...item, itemName: text })}
          placeholder="Item description"
          placeholderTextColor={COLORS.textMuted}
          className="min-h-[42px] flex-1 rounded-lg border border-border bg-surface px-3 font-sans-medium text-sm text-ink"
        />
        {canRemove ? (
          <TouchableOpacity
            onPress={onRemove}
            className="ml-2 min-h-[42px] min-w-[42px] items-center justify-center rounded-lg border border-border bg-surface"
            accessibilityRole="button"
            accessibilityLabel="Remove item"
          >
            <Trash2 size={16} color={COLORS.danger} />
          </TouchableOpacity>
        ) : null}
      </View>

      <View className="mt-2.5 flex-row gap-2">
        <View className="flex-1">
          <Text className="mb-1 font-sans text-[11px] text-secondary">Qty</Text>
          <TextInput
            value={item.quantity}
            onChangeText={(text) => onChange({ ...item, quantity: text })}
            keyboardType="decimal-pad"
            className="min-h-[42px] rounded-lg border border-border bg-surface px-2.5 font-sans text-sm text-ink"
          />
        </View>
        <View className="flex-[1.4]">
          <Text className="mb-1 font-sans text-[11px] text-secondary">Rate (₹)</Text>
          <TextInput
            value={item.unitPriceRupees}
            onChangeText={(text) => onChange({ ...item, unitPriceRupees: text })}
            keyboardType="decimal-pad"
            className="min-h-[42px] rounded-lg border border-border bg-surface px-2.5 font-sans text-sm text-ink"
          />
        </View>
        <View className="flex-1">
          <Text className="mb-1 font-sans text-[11px] text-secondary">GST %</Text>
          <TextInput
            value={String(item.taxRateBps / 100)}
            onChangeText={(text) => {
              const pct = Number.parseFloat(text);
              const bps = Number.isFinite(pct) && pct >= 0 ? Math.round(pct * 100) : 0;
              onChange({ ...item, taxRateBps: Math.min(bps, 5000) });
            }}
            keyboardType="decimal-pad"
            className="min-h-[42px] rounded-lg border border-border bg-surface px-2.5 font-sans text-sm text-ink"
          />
        </View>
      </View>

      <View className="mt-2 flex-row items-center justify-between">
        <Text className="font-sans text-xs text-muted">
          Tax: {formatPaiseToInr(computed.lineTaxPaise, { alwaysShowPaise: true })}
        </Text>
        <Text className="font-sans-semibold text-sm text-ink">
          {formatPaiseToInr(computed.lineTotalPaise, { alwaysShowPaise: true })}
        </Text>
      </View>
    </View>
  );
}
