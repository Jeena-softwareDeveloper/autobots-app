import React from 'react';
import { StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { lightTap } from '../../native/haptics';
import { rf } from '../../theme/responsive';
import type { ChipOption } from '../../constants/businessIntake';

export interface ChipGroupProps<T extends string> {
  label: string;
  helper?: string;
  options: Array<ChipOption<T>>;
  selected: T[];
  onToggle: (value: T) => void;
  colors: { title: string; secondary: string; surface: string; border: string };
}

/** Quick-select chips; single or multi select is decided by the caller's `onToggle`. */
export function ChipGroup<T extends string>({
  label,
  helper,
  options,
  selected,
  onToggle,
  colors
}: ChipGroupProps<T>): React.JSX.Element {
  return (
    <View style={styles.group}>
      <View style={styles.labelRow}>
        <Text style={[styles.label, { color: colors.title }]}>{label}</Text>
        {helper ? <Text style={[styles.helper, { color: colors.secondary }]}>{helper}</Text> : null}
      </View>
      <View style={styles.wrap}>
        {options.map((option) => {
          const active = selected.includes(option.value);
          return (
            <TouchableOpacity
              key={option.value}
              onPress={() => {
                lightTap();
                onToggle(option.value);
              }}
              style={[
                styles.chip,
                active ? styles.chipActive : { backgroundColor: colors.surface, borderColor: colors.border }
              ]}
              accessibilityRole="button"
              accessibilityState={{ selected: active }}
            >
              <Text style={[styles.chipText, { color: active ? '#FFFFFF' : colors.secondary }]}>{option.label}</Text>
            </TouchableOpacity>
          );
        })}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  group: {
    gap: 8
  },
  labelRow: {
    flexDirection: 'row',
    alignItems: 'baseline',
    justifyContent: 'space-between',
    gap: 8
  },
  label: {
    fontSize: rf(14),
    fontWeight: '700'
  },
  helper: {
    fontSize: rf(11.5),
    fontWeight: '500'
  },
  wrap: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8
  },
  chip: {
    borderRadius: 999,
    borderWidth: 1,
    paddingHorizontal: 12,
    paddingVertical: 7
  },
  chipActive: {
    backgroundColor: '#0052CC',
    borderColor: '#0052CC'
  },
  chipText: {
    fontSize: rf(13),
    fontWeight: '600'
  }
});
