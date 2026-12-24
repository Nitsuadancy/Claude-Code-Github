import { LinearGradient } from 'expo-linear-gradient';
import type { ReactNode } from 'react';
import { Pressable, StyleSheet, Text, useWindowDimensions, View } from 'react-native';

import type { DietProfile } from '@/lib/diet';
import { stockLabel } from '@/lib/limits';
import { formatCents } from '@/lib/money';
import { dishTitle } from '@/lib/typography';
import { colors, fonts, radius, spacing } from '@/theme';
import type { MenuItem } from '@/types';

import { DietNote } from './diet';
import { DietaryIcons } from './dish';
import { Icon } from './icon';
import { Photo } from './photo';

/** Everything a dish needs to draw itself on a kitchen's page. */
export interface DishView {
  item: MenuItem;
  /** Portions left that day, or null when there's no limit. */
  left: number | null;
  soldOut: boolean;
  diet: DietProfile;
  onOpen: () => void;
  /** The + button or stepper; left out when the kitchen can't take an order. */
  control?: ReactNode;
}

/** "Only 3 left today" or "Sold out", on the photo. */
function PhotoNote({ item, left, soldOut, right }: Pick<DishView, 'item' | 'left' | 'soldOut'> & { right?: boolean }) {
  const label = !item.available ? 'Unavailable' : soldOut ? 'Sold out' : stockLabel(left);
  if (!label) return null;
  return (
    <View style={[styles.note, right && styles.noteRight, !soldOut && styles.noteLow]}>
      <Text style={[styles.noteText, !soldOut && { color: colors.ink }]} maxFontSizeMultiplier={1.15}>
        {label}
      </Text>
    </View>
  );
}

/** The dish a kitchen is known for: a full-width photo with its name across the bottom. */
export function FeatureDish({ item, left, soldOut, diet, onOpen, control, accent }: DishView & { accent: string }) {
  return (
    <View style={[styles.feature, soldOut && styles.dim]}>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={`${item.name}, the chef’s signature, ${formatCents(item.priceCents)}. Show details`}
        onPress={onOpen}>
        <View style={styles.featurePhoto}>
          <Photo uri={item.photoUri!} size="card" style={StyleSheet.absoluteFill} />
          <LinearGradient
            colors={['rgba(10,9,8,0)', 'rgba(10,9,8,0.82)']}
            locations={[0.42, 1]}
            style={StyleSheet.absoluteFill}
          />
          <View style={styles.featureTop}>
            <View style={[styles.badge, { backgroundColor: accent }]}>
              <Text style={styles.badgeText} maxFontSizeMultiplier={1.2}>
                Chef’s signature
              </Text>
            </View>
          </View>
          <PhotoNote item={item} left={left} soldOut={soldOut} right />
          <View style={styles.featureText}>
            <Text style={styles.featureName} maxFontSizeMultiplier={1.25}>
              {dishTitle(item.name)}
            </Text>
            <Text style={styles.featurePrice} maxFontSizeMultiplier={1.3}>
              {formatCents(item.priceCents)}
            </Text>
          </View>
        </View>
        {item.description ? (
          <View style={styles.featureBody}>
            <Text style={styles.description} numberOfLines={3}>
              {item.description}
            </Text>
            <DietaryIcons tags={item.dietary} />
            <DietNote item={item} profile={diet} />
          </View>
        ) : null}
      </Pressable>
      {control ? <View style={styles.featureControl}>{control}</View> : null}
    </View>
  );
}

/** Half-width dish: a square photo with the add button on its corner. */
export function GridDish({ item, left, soldOut, diet, onOpen, control, width }: DishView & { width: number }) {
  return (
    <View style={[{ width }, soldOut && styles.dim]}>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={`${item.name}, ${formatCents(item.priceCents)}. Show details`}
        onPress={onOpen}
        style={({ pressed }) => pressed && { opacity: 0.85 }}>
        <View style={[styles.square, { height: width }]}>
          <Photo uri={item.photoUri!} size="card" style={StyleSheet.absoluteFill} />
          <PhotoNote item={item} left={left} soldOut={soldOut} />
        </View>
        <View style={styles.gridText}>
          <Text style={styles.gridName} numberOfLines={2}>
            {dishTitle(item.name)}
          </Text>
          <Text style={styles.price}>
            {formatCents(item.priceCents)}
            {item.popular ? <Text style={styles.popular}>{'  '}Most ordered</Text> : null}
          </Text>
          <DietNote item={item} profile={diet} />
        </View>
      </Pressable>
      {control ? <View style={[styles.gridControl, { top: width - 50 }]}>{control}</View> : null}
    </View>
  );
}

/** Full-width dish: for ones without a photo, or the odd one out in a grid. */
export function RowDish({ item, left, soldOut, diet, onOpen, control }: DishView) {
  const stock = !item.available ? 'Unavailable' : stockLabel(left);
  return (
    <View style={[styles.rowDish, soldOut && styles.dim]}>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={`${item.name}, ${formatCents(item.priceCents)}. Show details`}
        onPress={onOpen}
        style={({ pressed }) => [styles.rowMain, pressed && { opacity: 0.85 }]}>
        {item.photoUri ? <Photo uri={item.photoUri} size="thumb" style={styles.rowPhoto} /> : null}
        <View style={styles.rowText}>
          <Text style={styles.gridName}>{dishTitle(item.name)}</Text>
          {item.description ? (
            <Text style={styles.rowDescription} numberOfLines={2}>
              {item.description}
            </Text>
          ) : null}
          <Text style={styles.price}>
            {formatCents(item.priceCents)}
            {item.popular ? <Text style={styles.popular}>{'  '}Most ordered</Text> : null}
          </Text>
          {stock ? <Text style={[styles.stock, soldOut && { color: colors.textMuted }]}>{stock}</Text> : null}
          <DietNote item={item} profile={diet} />
        </View>
      </Pressable>
      {control ? <View style={styles.rowControl}>{control}</View> : null}
    </View>
  );
}

/** One column of the facts strip under a kitchen's name. */
export interface KitchenFact {
  value: string;
  label: string;
  star?: boolean;
}

export function FactStrip({ facts }: { facts: KitchenFact[] }) {
  const { width } = useWindowDimensions();
  return (
    <View style={styles.strip}>
      {facts.map((f, i) => (
        <View key={f.label} style={[styles.fact, i > 0 && styles.factLine]} accessible accessibilityLabel={`${f.value}, ${f.label}`}>
          <View style={styles.factValueRow}>
            {f.star ? <Icon name="star" size={15} color={colors.gold} /> : null}
            <Text style={[styles.factValue, width < 360 && { fontSize: 15 }]} numberOfLines={1} adjustsFontSizeToFit maxFontSizeMultiplier={1.2}>
              {f.value}
            </Text>
          </View>
          <Text style={styles.factLabel} numberOfLines={1} maxFontSizeMultiplier={1.2}>
            {f.label}
          </Text>
        </View>
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  dim: { opacity: 0.5 },
  note: {
    position: 'absolute',
    top: 11,
    left: 11,
    height: 27,
    paddingHorizontal: 10,
    borderRadius: 14,
    justifyContent: 'center',
    backgroundColor: 'rgba(10,9,8,0.72)',
  },
  noteRight: { left: undefined, right: 14, top: 14 },
  noteLow: { backgroundColor: colors.goldBright },
  noteText: { fontFamily: fonts.semibold, fontSize: 12, color: colors.ivory },
  feature: { borderRadius: radius.xl, backgroundColor: colors.veil, overflow: 'hidden' },
  featurePhoto: { height: 288, justifyContent: 'flex-end' },
  featureText: { padding: spacing.md + 2, paddingRight: 84, gap: 2 },
  featureTop: { position: 'absolute', top: 14, left: 14 },
  badge: { height: 28, paddingHorizontal: 12, borderRadius: 14, justifyContent: 'center' },
  badgeText: { fontFamily: fonts.bold, fontSize: 13, color: colors.onGold },
  featureName: { fontFamily: fonts.display, fontSize: 28, lineHeight: 31, letterSpacing: -0.9, color: colors.ivory },
  featurePrice: { fontFamily: fonts.semibold, fontSize: 17, color: colors.ivory, marginTop: 3, fontVariant: ['tabular-nums'] },
  featureBody: { padding: spacing.md + 2, gap: 7 },
  // On the photo's bottom corner, clear of the name.
  featureControl: { position: 'absolute', top: 288 - 62, right: 14, alignItems: 'flex-end' },
  description: { fontFamily: fonts.body, fontSize: 15, lineHeight: 22, color: 'rgba(239,234,225,0.82)' },
  square: { borderRadius: radius.lg, overflow: 'hidden', backgroundColor: colors.surface },
  gridText: { paddingTop: 11, paddingHorizontal: 2, gap: 3 },
  gridName: { fontFamily: fonts.semibold, fontSize: 16, lineHeight: 20, letterSpacing: -0.3, color: colors.ivory },
  price: { fontFamily: fonts.semibold, fontSize: 15, color: colors.text, fontVariant: ['tabular-nums'] },
  popular: { fontFamily: fonts.medium, fontSize: 13, color: colors.gold },
  gridControl: { position: 'absolute', right: 10 },
  rowDish: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    padding: 10,
    paddingRight: 14,
    borderRadius: radius.lg,
    backgroundColor: colors.veil,
  },
  rowMain: { flex: 1, flexDirection: 'row', alignItems: 'center', gap: 14, minHeight: 72 },
  rowPhoto: { width: 92, height: 92, borderRadius: 18 },
  rowText: { flex: 1, gap: 4, paddingVertical: 4, paddingLeft: 4 },
  rowDescription: { fontFamily: fonts.body, fontSize: 14, lineHeight: 19, color: colors.textMuted },
  rowControl: { alignSelf: 'center' },
  stock: { fontFamily: fonts.medium, fontSize: 13, color: colors.goldBright },
  strip: { flexDirection: 'row', borderRadius: radius.lg, backgroundColor: colors.veil, paddingVertical: 15 },
  fact: { flex: 1, alignItems: 'center', gap: 2, paddingHorizontal: 8 },
  factLine: { borderLeftWidth: StyleSheet.hairlineWidth, borderColor: 'rgba(255,246,232,0.18)' },
  factValueRow: { flexDirection: 'row', alignItems: 'center', gap: 4 },
  factValue: { fontFamily: fonts.display, fontSize: 18, letterSpacing: -0.5, color: colors.ivory, fontVariant: ['tabular-nums'] },
  factLabel: { fontFamily: fonts.medium, fontSize: 12, color: colors.textMuted },
});
