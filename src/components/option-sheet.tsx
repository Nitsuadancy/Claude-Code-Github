import { Pressable, StyleSheet, Text, View } from 'react-native';

import * as haptics from '@/lib/haptics';
import { colors, fonts } from '@/theme';

import { Icon } from './icon';
import { Group, ListRow } from './list';
import { Sheet } from './sheet';
import { GoldButton } from './ui';

export interface Option<T extends string> {
  value: T;
  label: string;
}

/**
 * Bottom sheet listing options. Single-select closes on tap; multi-select
 * shows checkmarks and a Done button.
 */
export function OptionSheet<T extends string>({
  visible,
  title,
  options,
  selected,
  multiple = false,
  onSelect,
  onClose,
}: {
  visible: boolean;
  title: string;
  options: Option<T>[];
  selected: T[];
  multiple?: boolean;
  onSelect: (values: T[]) => void;
  onClose: () => void;
}) {
  const toggle = (value: T) => {
    haptics.tap();
    if (!multiple) {
      onSelect([value]);
      onClose();
      return;
    }
    onSelect(selected.includes(value) ? selected.filter((v) => v !== value) : [...selected, value]);
  };

  return (
    <Sheet
      visible={visible}
      title={title}
      onClose={onClose}
      right={
        multiple && selected.length > 0 ? (
          <Pressable accessibilityRole="button" onPress={() => onSelect([])} hitSlop={8} style={styles.clear}>
            <Text style={styles.clearText}>Clear</Text>
          </Pressable>
        ) : null
      }
      footer={multiple ? <GoldButton title="Done" onPress={onClose} /> : undefined}>
      <Group>
        {options.map((option) => {
          const on = selected.includes(option.value);
          return (
            <ListRow
              key={option.value}
              label={option.label}
              accessibilityLabel={option.label}
              accessibilityRole={multiple ? 'checkbox' : 'radio'}
              checked={on}
              onPress={() => toggle(option.value)}
              trailing={<CheckMark on={on} />}
            />
          );
        })}
      </Group>
    </Sheet>
  );
}

/** A round check: filled ivory when on, an empty ring when off. */
export function CheckMark({ on, size = 24 }: { on: boolean; size?: number }) {
  return (
    <View style={[styles.mark, { width: size, height: size, borderRadius: size / 2 }, on && styles.markOn]}>
      {on ? <Icon name="check" size={size * 0.62} color={colors.ink} /> : null}
    </View>
  );
}

const styles = StyleSheet.create({
  clear: { height: 38, justifyContent: 'center', paddingHorizontal: 4 },
  clearText: { fontFamily: fonts.semibold, fontSize: 15, color: colors.gold },
  mark: { borderWidth: 1.5, borderColor: colors.borderStrong, alignItems: 'center', justifyContent: 'center' },
  markOn: { backgroundColor: colors.ivory, borderColor: colors.ivory },
});
