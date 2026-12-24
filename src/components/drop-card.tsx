import { LinearGradient } from 'expo-linear-gradient';
import { router } from 'expo-router';
import { StyleSheet, Text, View } from 'react-native';

import { countdownParts } from '@/lib/countdown';
import { dropItems, formatDropPickup, formatDropPickupShort } from '@/lib/drops';
import { useNow } from '@/lib/use-now';
import { colors, fonts, radius, spacing } from '@/theme';
import type { Drop, Restaurant } from '@/types';

import { Glass } from './material';
import { PressableScale } from './motion';
import { Photo } from './photo';

/** A live countdown as tiles: 08 days, 09 hours, 20 minutes. */
export function CountdownTiles({ to }: { to: string }) {
  const parts = countdownParts(to, useNow());
  if (!parts) return null;
  return (
    <View style={styles.tiles} accessible accessibilityLabel={`Orders close in ${parts.map((p) => `${p.value} ${p.unit}`).join(', ')}`}>
      {parts.map((p) => (
        <Glass key={p.unit} style={styles.tile} round={13}>
          <Text style={styles.tileValue} maxFontSizeMultiplier={1.1}>
            {String(p.value).padStart(2, '0')}
          </Text>
          <Text style={styles.tileUnit} maxFontSizeMultiplier={1.1}>
            {p.unit}
          </Text>
        </Glass>
      ))}
    </View>
  );
}

/** A kitchen's drop: the food full bleed, when to pick it up, and the clock running down. */
export function DropCard({
  drop,
  restaurant,
  accent = colors.gold,
  now,
  showKitchen = false,
}: {
  drop: Drop;
  restaurant: Restaurant;
  accent?: string;
  now: Date;
  /** On the home screen the card names the kitchen too. */
  showKitchen?: boolean;
}) {
  const items = dropItems(restaurant.menu, drop);
  const photo = items.find((m) => m.photoUri)?.photoUri ?? restaurant.coverUris[0];
  const open = new Date(drop.closesAt) > now;
  return (
    <PressableScale
      accessibilityRole="button"
      accessibilityLabel={`Drop: ${drop.title}${showKitchen ? ` from ${restaurant.name}` : ''}. ${formatDropPickup(drop, now)}. Open`}
      onPress={() => router.push({ pathname: '/drop/[id]', params: { id: drop.id, kitchen: restaurant.id } })}
      style={styles.card}>
      {photo ? <Photo uri={photo} size="card" style={StyleSheet.absoluteFill} /> : null}
      <LinearGradient
        colors={['rgba(10,9,8,0.42)', 'rgba(10,9,8,0.10)', 'rgba(10,9,8,0.92)']}
        locations={[0, 0.32, 0.95]}
        style={StyleSheet.absoluteFill}
      />
      <View style={styles.top}>
        <View style={[styles.tag, { backgroundColor: accent }]}>
          <Text style={styles.tagText} maxFontSizeMultiplier={1.2}>
            Drop
          </Text>
        </View>
        {open ? <CountdownTiles to={drop.closesAt} /> : null}
      </View>
      <View style={styles.text}>
        {showKitchen ? (
          <Text style={styles.kitchen} numberOfLines={1}>
            {restaurant.name}
          </Text>
        ) : null}
        <Text style={styles.title} numberOfLines={2} maxFontSizeMultiplier={1.25}>
          {drop.title}
        </Text>
        <Text style={styles.meta} numberOfLines={1}>
          {open ? `Pickup ${formatDropPickupShort(drop, now)}` : 'Orders closed'}
        </Text>
      </View>
    </PressableScale>
  );
}

const styles = StyleSheet.create({
  card: { height: 236, borderRadius: radius.lg, overflow: 'hidden', backgroundColor: colors.surface, marginBottom: spacing.md },
  top: { position: 'absolute', top: 14, left: 14, right: 14, flexDirection: 'row', alignItems: 'flex-start', justifyContent: 'space-between' },
  tag: { height: 28, paddingHorizontal: 12, borderRadius: 14, justifyContent: 'center' },
  tagText: { fontFamily: fonts.bold, fontSize: 13, color: colors.onGold },
  text: { position: 'absolute', left: 18, right: 18, bottom: 16, gap: 3 },
  kitchen: { fontFamily: fonts.semibold, fontSize: 14, color: 'rgba(247,244,238,0.86)' },
  title: { fontFamily: fonts.display, fontSize: 26, lineHeight: 29, letterSpacing: -0.8, color: colors.ivory },
  meta: { fontFamily: fonts.medium, fontSize: 14, color: 'rgba(247,244,238,0.78)', fontVariant: ['tabular-nums'] },
  tiles: { flexDirection: 'row', gap: 5 },
  tile: { width: 46, height: 50, alignItems: 'center', justifyContent: 'center', overflow: 'hidden' },
  tileValue: { fontFamily: fonts.bold, fontSize: 18, lineHeight: 21, color: colors.ivory, fontVariant: ['tabular-nums'] },
  tileUnit: { fontFamily: fonts.medium, fontSize: 10, lineHeight: 13, color: 'rgba(247,244,238,0.72)' },
});
