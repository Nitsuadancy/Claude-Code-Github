import { LinearGradient } from 'expo-linear-gradient';
import { useState } from 'react';
import { Modal, Pressable, ScrollView, StyleSheet, Text, useWindowDimensions, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import type { DietProfile } from '@/lib/diet';
import { allergenSentence, DIETARY_TAGS } from '@/lib/dietary';
import { stockLabel } from '@/lib/limits';
import { formatCents } from '@/lib/money';
import { dishTitle } from '@/lib/typography';
import { colors, fonts, gutter, radius, spacing } from '@/theme';
import type { DietaryTag, MenuItem } from '@/types';

import { Stepper } from './add-control';
import { DietNote } from './diet';
import { Icon } from './icon';
import { Photo } from './photo';
import { GoldButton, Heading, IconCircleButton } from './ui';

/**
 * Dietary marks in plain words ("Vegetarian · Gluten-free"), so nobody has
 * to decode menu shorthand. With labels, each gets a small pill.
 */
export function DietaryIcons({ tags, withLabels }: { tags: DietaryTag[]; withLabels?: boolean }) {
  const shown = DIETARY_TAGS.filter((t) => tags.includes(t.value));
  if (!shown.length) return null;
  if (!withLabels) {
    return (
      <Text style={styles.codeBox} accessibilityLabel={shown.map((t) => t.label).join(', ')}>
        {shown.map((t) => t.label).join(' · ')}
      </Text>
    );
  }
  return (
    <View style={styles.dietRow} accessibilityLabel={shown.map((t) => t.label).join(', ')}>
      {shown.map((t) => (
        <View key={t.value} style={styles.dietPill}>
          <Text style={styles.dietText}>{t.label}</Text>
        </View>
      ))}
    </View>
  );
}

/** "Only 3 left today" / "Sold out today" in gold or muted text. */
export function StockNote({ remaining }: { remaining: number | null }) {
  const label = stockLabel(remaining);
  if (!label) return null;
  return (
    <View style={styles.stock}>
      <Icon
        name={remaining === 0 ? 'clock-outline' : 'fire'}
        size={13}
        color={remaining === 0 ? colors.textMuted : colors.gold}
      />
      <Text style={[styles.stockText, remaining === 0 && { color: colors.textMuted }]}>{label}</Text>
    </View>
  );
}

/**
 * Full dish details in a bottom sheet: big photo, description, dietary tags,
 * allergens, how many, and an add button with the running price.
 */
export function DishSheet({
  item,
  ...rest
}: {
  item: MenuItem | null;
  signature: boolean;
  remaining: number | null;
  quantityInCart: number;
  canOrder: boolean;
  diet?: DietProfile;
  onAdd: (count: number) => void;
  onClose: () => void;
}) {
  return (
    <Modal visible={!!item} transparent animationType="slide" onRequestClose={rest.onClose}>
      <Pressable style={styles.backdrop} onPress={rest.onClose} accessibilityLabel="Close" />
      {/* Keyed by dish, so the count starts at 1 for each one. */}
      {item ? <DishDetails key={item.id} item={item} {...rest} /> : null}
    </Modal>
  );
}

function DishDetails({
  item,
  signature,
  remaining,
  quantityInCart,
  canOrder,
  diet,
  onAdd,
  onClose,
}: {
  item: MenuItem;
  signature: boolean;
  remaining: number | null;
  quantityInCart: number;
  canOrder: boolean;
  diet?: DietProfile;
  onAdd: (count: number) => void;
  onClose: () => void;
}) {
  const [count, setCount] = useState(1);
  const { height } = useWindowDimensions();
  const canAdd = remaining === null ? 99 : Math.max(0, remaining - quantityInCart);
  const allergens = allergenSentence(item.allergens);
  return (
    <SafeAreaView edges={['bottom']} style={styles.sheet}>
      <ScrollView bounces={false}>
        {item.photoUri ? (
          <View style={{ height: Math.min(400, Math.round(height * 0.44)) }}>
            <Photo uri={item.photoUri} size="full" style={StyleSheet.absoluteFill} />
            <LinearGradient colors={['rgba(22,20,18,0)', colors.surface]} locations={[0.55, 1]} style={StyleSheet.absoluteFill} />
          </View>
        ) : (
          <View style={{ height: 64 }} />
        )}
        <View style={styles.body}>
          <View style={{ gap: 6 }}>
            {signature || item.popular ? (
              <Text style={styles.kicker}>
                {[signature && 'Chef’s signature', item.popular && 'Most ordered'].filter(Boolean).join(' · ')}
              </Text>
            ) : null}
            <Heading size={32}>{dishTitle(item.name)}</Heading>
            <Text style={styles.price}>{formatCents(item.priceCents)}</Text>
          </View>
          {item.description ? <Text style={styles.description}>{item.description}</Text> : null}
          <DietaryIcons tags={item.dietary} withLabels />
          <StockNote remaining={remaining} />
          {diet ? <DietNote item={item} profile={diet} /> : null}
          {allergens || item.ingredients ? (
            <View style={styles.facts}>
              {allergens ? (
                <View style={styles.allergens}>
                  <Icon name="alert-outline" size={18} color={colors.gold} />
                  <Text style={styles.allergenText}>{allergens}</Text>
                </View>
              ) : null}
              {item.ingredients ? (
                <Text style={styles.ingredients}>
                  <Text style={styles.ingredientsLabel}>Ingredients: </Text>
                  {item.ingredients}
                  {item.netWeight ? ` · Net wt. ${item.netWeight}` : ''}
                </Text>
              ) : null}
            </View>
          ) : null}
        </View>
      </ScrollView>
      <View style={styles.close}>
        <IconCircleButton icon="close" label="Close" onPress={onClose} size={42} />
      </View>
      <View style={styles.footer}>
        {canOrder && item.available ? (
          canAdd > 0 ? (
            <>
              <Stepper label={item.name} value={count} max={canAdd} onChange={setCount} />
              <GoldButton
                title={`${quantityInCart ? 'Add more' : 'Add'} · ${formatCents(item.priceCents * count)}`}
                onPress={() => onAdd(count)}
                style={{ flex: 1 }}
              />
            </>
          ) : (
            <GoldButton
              title={remaining === 0 ? 'Sold out today' : 'You have the last ones'}
              disabled
              onPress={onClose}
              style={{ flex: 1 }}
            />
          )
        ) : (
          <GoldButton title="Close" variant="outline" onPress={onClose} style={{ flex: 1 }} />
        )}
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  dietRow: { flexDirection: 'row', flexWrap: 'wrap', gap: 7, alignItems: 'center' },
  dietPill: { height: 32, paddingHorizontal: 13, borderRadius: 16, justifyContent: 'center', backgroundColor: colors.veil },
  dietText: { fontFamily: fonts.semibold, fontSize: 13, color: colors.text },
  codeBox: { fontFamily: fonts.medium, fontSize: 13, color: colors.textMuted },
  stock: { flexDirection: 'row', alignItems: 'center', gap: 5 },
  stockText: { fontFamily: fonts.semibold, fontSize: 14, color: colors.goldBright },
  backdrop: { flex: 1, backgroundColor: colors.overlay },
  sheet: {
    maxHeight: '92%',
    backgroundColor: colors.surface,
    borderTopLeftRadius: radius.xl,
    borderTopRightRadius: radius.xl,
    overflow: 'hidden',
  },
  close: { position: 'absolute', top: 14, right: 14 },
  body: { paddingHorizontal: gutter + 2, paddingBottom: spacing.lg, gap: spacing.md, marginTop: -26 },
  kicker: { fontFamily: fonts.semibold, fontSize: 14, color: colors.gold },
  price: { fontFamily: fonts.semibold, fontSize: 19, color: colors.ivory, fontVariant: ['tabular-nums'] },
  description: { fontFamily: fonts.body, fontSize: 16, lineHeight: 24, color: colors.text },
  facts: { gap: 10, padding: spacing.md, borderRadius: radius.md, backgroundColor: colors.veil },
  allergens: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  allergenText: { fontFamily: fonts.semibold, fontSize: 14, lineHeight: 20, color: colors.ivory, flex: 1 },
  ingredients: { fontFamily: fonts.body, fontSize: 14, lineHeight: 20, color: colors.textMuted },
  ingredientsLabel: { fontFamily: fonts.semibold, color: colors.text },
  footer: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    paddingHorizontal: gutter,
    paddingTop: 14,
    paddingBottom: spacing.md,
    borderTopWidth: StyleSheet.hairlineWidth,
    borderColor: colors.border,
  },
});
