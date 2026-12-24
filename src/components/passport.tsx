import { router } from 'expo-router';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import { accentColor } from '@/data/accents';
import { formatMonthDay } from '@/lib/orders';
import { stampTilt, type Stamp } from '@/lib/passport';
import { mix } from '@/lib/tint';
import { colors, fonts } from '@/theme';
import type { Restaurant } from '@/types';

import { Paper } from './material';
import { SpringIn } from './motion';
import { Photo } from './photo';
import { Rays } from './ui';

/** One stamp: the kitchen's food inside a double ring, pressed at a slight angle. */
export function PassportStamp({
  restaurant,
  size = 68,
  date,
}: {
  restaurant: Restaurant;
  size?: number;
  /** Printed across the stamp in the kitchen's color, for stamps on the passport page. */
  date?: string;
}) {
  const cover = restaurant.coverUris[0];
  // On paper the ring is ink in the kitchen's own color; on dark screens it's gold.
  const ink = date ? mix(accentColor(restaurant.accent), colors.ink, 0.5) : colors.gold;
  const inner = size - 14;
  return (
    <View style={{ width: size, height: size, transform: [{ rotate: `${stampTilt(restaurant.id)}deg` }] }}>
      <View style={[styles.ring, { borderRadius: size / 2, borderColor: ink }]}>
        <View style={[styles.innerRing, { width: size - 8, height: size - 8, borderRadius: size / 2, borderColor: ink }]}>
          {cover ? (
            <Photo uri={cover} size="thumb" style={{ width: inner, height: inner, borderRadius: inner / 2 }} />
          ) : (
            <Text style={[styles.initial, { fontSize: size * 0.38, color: ink }]}>{restaurant.name.charAt(0)}</Text>
          )}
        </View>
      </View>
      {date ? (
        <View style={styles.dateWrap}>
          <Text style={[styles.dateBand, { backgroundColor: ink }]} maxFontSizeMultiplier={1.15}>
            {date}
          </Text>
        </View>
      ) : null}
    </View>
  );
}

/**
 * The neighborhood passport, on paper: stamps for kitchens you've picked up
 * from, and empty circles for the ones still to try. Each opens that kitchen.
 */
export function Passport({ city, stamps, kitchens }: { city: string; stamps: Stamp[]; kitchens: Restaurant[] }) {
  const earned = new Map(stamps.map((s) => [s.restaurantId, s]));
  const tried = kitchens
    .filter((k) => earned.has(k.id))
    .sort((a, b) => earned.get(a.id)!.firstPickupAt.localeCompare(earned.get(b.id)!.firstPickupAt));
  const toTry = kitchens.filter((k) => !earned.has(k.id));
  return (
    <Paper
      padding={22}
      sections={[
        <View key="cover">
          <View style={styles.watermarkClip}>
            <View style={styles.watermark}>
              <Rays size={230} opacity={0.55} />
            </View>
          </View>
          <Text style={styles.label}>Kitchen passport</Text>
          <Text style={styles.city} accessibilityRole="header" maxFontSizeMultiplier={1.2} numberOfLines={2} adjustsFontSizeToFit>
            {city}
          </Text>
          <Text style={styles.count}>
            {tried.length
              ? `${tried.length} of ${kitchens.length} kitchens stamped`
              : 'Pick up from a kitchen to earn your first stamp'}
          </Text>
        </View>,
        kitchens.length ? (
          <View key="stamps" style={styles.grid}>
            {[...tried, ...toTry].map((k, i) => {
              const stamp = earned.get(k.id);
              return (
                <Pressable
                  key={k.id}
                  accessibilityRole="button"
                  accessibilityLabel={stamp ? `${k.name}, stamped ${formatMonthDay(stamp.firstPickupAt)}` : `${k.name}, not tried yet`}
                  onPress={() => router.push({ pathname: '/restaurant/[id]', params: { id: k.id } })}
                  style={({ pressed }) => [styles.cell, pressed && { opacity: 0.6 }]}>
                  {stamp ? (
                    <SpringIn from={1.35} delay={150 + i * 70}>
                      <PassportStamp restaurant={k} size={86} date={formatMonthDay(stamp.firstPickupAt)} />
                    </SpringIn>
                  ) : (
                    <View style={styles.empty}>
                      <Text style={styles.emptyInitial}>{k.name.charAt(0)}</Text>
                    </View>
                  )}
                  <Text style={[styles.name, !stamp && { color: colors.inkMuted }]} numberOfLines={2} maxFontSizeMultiplier={1.2}>
                    {k.name}
                  </Text>
                </Pressable>
              );
            })}
          </View>
        ) : null,
      ]}
    />
  );
}

const styles = StyleSheet.create({
  ring: { ...StyleSheet.absoluteFill, borderWidth: 2, alignItems: 'center', justifyContent: 'center' },
  innerRing: { borderWidth: 1, alignItems: 'center', justifyContent: 'center' },
  initial: { fontFamily: fonts.display },
  dateWrap: { position: 'absolute', left: -10, right: -10, bottom: 4, alignItems: 'center' },
  dateBand: {
    overflow: 'hidden',
    borderRadius: 4,
    paddingHorizontal: 7,
    paddingVertical: 1,
    fontFamily: fonts.bold,
    fontSize: 12,
    lineHeight: 17,
    color: colors.paper,
    fontVariant: ['tabular-nums'],
  },
  // Fills the section edge to edge (it's inset by the ticket's padding) and trims the rays to the paper.
  watermarkClip: { position: 'absolute', top: -22, left: -22, right: -22, bottom: -12, overflow: 'hidden', borderTopRightRadius: 18 },
  watermark: { position: 'absolute', top: -70, right: -70, width: 230, height: 230 },
  label: { fontFamily: fonts.semibold, fontSize: 15, letterSpacing: -0.1, color: colors.inkGold },
  city: { fontFamily: fonts.display, fontSize: 44, lineHeight: 48, letterSpacing: -1.9, color: colors.ink, marginTop: 2 },
  count: { fontFamily: fonts.medium, fontSize: 15, color: colors.inkMuted, marginTop: 6, fontVariant: ['tabular-nums'] },
  grid: { flexDirection: 'row', flexWrap: 'wrap', rowGap: 22, marginHorizontal: -8, marginTop: 4 },
  cell: { width: '33.33%', alignItems: 'center', gap: 9, paddingHorizontal: 4 },
  empty: {
    width: 86,
    height: 86,
    borderRadius: 43,
    borderWidth: 1.5,
    borderStyle: 'dashed',
    borderColor: 'rgba(28,23,18,0.28)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  emptyInitial: { fontFamily: fonts.display, fontSize: 30, color: 'rgba(28,23,18,0.26)' },
  name: { fontFamily: fonts.semibold, fontSize: 13, lineHeight: 16, letterSpacing: -0.1, color: colors.ink, textAlign: 'center' },
});
