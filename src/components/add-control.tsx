import { Pressable, StyleSheet, Text, View } from 'react-native';

import * as haptics from '@/lib/haptics';
import { colors, fonts, shadow } from '@/theme';

import { Icon } from './icon';
import { Pop, SpringIn } from './motion';

/** A round + that springs open into a − 2 + stepper once the dish is in the cart. */
export function AddControl({
  name,
  quantity,
  atLimit = false,
  onAdd,
  onChange,
  size = 40,
}: {
  /** The dish, for screen readers. */
  name: string;
  quantity: number;
  /** No more portions left to add. */
  atLimit?: boolean;
  onAdd: () => void;
  onChange: (quantity: number) => void;
  size?: number;
}) {
  if (quantity <= 0) {
    return (
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={`Add ${name} to cart`}
        onPress={onAdd}
        hitSlop={8}
        style={({ pressed }) => [
          styles.add,
          { width: size, height: size, borderRadius: size / 2 },
          pressed && { transform: [{ scale: 0.9 }] },
        ]}>
        <Icon name="plus" size={size * 0.5} color={colors.ink} />
      </Pressable>
    );
  }
  return (
    <SpringIn style={[styles.stepper, { height: size, borderRadius: size / 2 }]}>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={`Remove one ${name}`}
        hitSlop={8}
        style={[styles.step, { width: size - 4, height: size }]}
        onPress={() => {
          haptics.tap();
          onChange(quantity - 1);
        }}>
        <Icon name={quantity === 1 ? 'trash-can-outline' : 'minus'} size={16} color={colors.ink} />
      </Pressable>
      <Pop trigger={quantity} to={1.3}>
        <Text style={styles.quantity} maxFontSizeMultiplier={1.2}>
          {quantity}
        </Text>
      </Pop>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={`Add one ${name}`}
        accessibilityState={{ disabled: atLimit }}
        disabled={atLimit}
        hitSlop={8}
        style={[styles.step, { width: size - 4, height: size }]}
        onPress={onAdd}>
        <Icon name="plus" size={16} color={atLimit ? 'rgba(28,23,18,0.3)' : colors.ink} />
      </Pressable>
    </SpringIn>
  );
}

/** − 2 + for picking how many before adding, or a quantity on the cart. */
export function Stepper({
  label,
  value,
  min = 1,
  max,
  onChange,
}: {
  label: string;
  value: number;
  min?: number;
  max?: number;
  onChange: (value: number) => void;
}) {
  const less = value > min;
  const more = max === undefined || value < max;
  return (
    <View style={styles.picker} accessible={false}>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={`One less ${label}`}
        accessibilityState={{ disabled: !less }}
        disabled={!less}
        hitSlop={6}
        style={styles.pickerStep}
        onPress={() => {
          haptics.tap();
          onChange(value - 1);
        }}>
        <Icon name="minus" size={18} color={less ? colors.ivory : colors.textFaint} />
      </Pressable>
      <Pop trigger={value} to={1.2}>
        <Text style={styles.pickerValue} maxFontSizeMultiplier={1.2} accessibilityLabel={`${value} ${label}`}>
          {value}
        </Text>
      </Pop>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={`One more ${label}`}
        accessibilityState={{ disabled: !more }}
        disabled={!more}
        hitSlop={6}
        style={styles.pickerStep}
        onPress={() => {
          haptics.tap();
          onChange(value + 1);
        }}>
        <Icon name="plus" size={18} color={more ? colors.ivory : colors.textFaint} />
      </Pressable>
    </View>
  );
}

const styles = StyleSheet.create({
  add: { ...shadow, backgroundColor: colors.ivory, alignItems: 'center', justifyContent: 'center' },
  stepper: { ...shadow, flexDirection: 'row', alignItems: 'center', backgroundColor: colors.ivory },
  step: { alignItems: 'center', justifyContent: 'center' },
  quantity: {
    minWidth: 16,
    textAlign: 'center',
    fontFamily: fonts.bold,
    fontSize: 15,
    color: colors.ink,
    fontVariant: ['tabular-nums'],
  },
  picker: {
    flexDirection: 'row',
    alignItems: 'center',
    height: 56,
    borderRadius: 28,
    backgroundColor: colors.veilStrong,
  },
  pickerStep: { width: 48, height: 56, alignItems: 'center', justifyContent: 'center' },
  pickerValue: {
    minWidth: 20,
    textAlign: 'center',
    fontFamily: fonts.bold,
    fontSize: 18,
    color: colors.ivory,
    fontVariant: ['tabular-nums'],
  },
});
