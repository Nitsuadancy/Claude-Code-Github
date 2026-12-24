import { LinearGradient } from 'expo-linear-gradient';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import { formatMonthDay } from '@/lib/orders';
import { formatCents } from '@/lib/money';
import { dishTitle } from '@/lib/typography';
import { colors, fonts, radius, spacing } from '@/theme';
import type { MenuItem, Order, Restaurant } from '@/types';

import { PressableScale } from './motion';
import { RestaurantCover } from './restaurant-card';
import { Icon } from './icon';
import { Photo } from './photo';

/** "Order again" card: the kitchen, what you had, and a one-tap reorder. */
export function OrderAgainCard({
  order,
  restaurant,
  onReorder,
  onOpen,
  wide,
}: {
  order: Order;
  restaurant: Restaurant;
  onReorder: () => void;
  onOpen: () => void;
  /** Fill the row instead of the fixed card width, for when there's only one. */
  wide?: boolean;
}) {
  const summary = order.lines.map((l) => `${l.quantity} × ${l.name}`).join(', ');
  const [first] = order.lines;
  const more = order.lines.length - 1;
  // Show the dish they had, when the kitchen still has a photo of it.
  const had = order.lines.map((l) => restaurant.menu.find((m) => m.id === l.itemId || m.name === l.name)?.photoUri).find(Boolean);
  // Opening the kitchen and reordering are sibling buttons, never nested.
  return (
    <View style={wide ? { width: '100%' } : { width: 236 }}>
      <PressableScale
        accessibilityRole="button"
        accessibilityLabel={`${restaurant.name}. Last time: ${summary}`}
        onPress={onOpen}
        style={{ gap: 12 }}>
        <View style={[styles.againPhoto, wide && { aspectRatio: 2 }]}>
          {had ? (
            <Photo uri={had} size="card" style={StyleSheet.absoluteFill} />
          ) : (
            <RestaurantCover restaurant={restaurant} style={StyleSheet.absoluteFill} monogramSize={48} />
          )}
        </View>
        <View style={{ gap: 2 }}>
          <View style={styles.againTop}>
            <Text style={styles.againName} numberOfLines={1}>
              {first ? first.name : restaurant.name}
            </Text>
            {more > 0 ? <Text style={styles.againMore}>+{more}</Text> : null}
          </View>
          <Text style={styles.againKitchen} numberOfLines={1}>
            {restaurant.name}, {formatMonthDay(order.createdAt)}
          </Text>
        </View>
      </PressableScale>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={`Reorder from ${restaurant.name}`}
        onPress={onReorder}
        hitSlop={6}
        style={({ pressed }) => [styles.reorder, pressed && { opacity: 0.8 }]}>
        <Icon name="replay" size={16} color={colors.ink} />
        <Text style={styles.reorderText} maxFontSizeMultiplier={1.2}>
          Reorder
        </Text>
      </Pressable>
    </View>
  );
}

/** A tall photo with the kitchen's name across it, and one line under the name. */
function PosterCard({ restaurant, line, onPress }: { restaurant: Restaurant; line: string; onPress: () => void }) {
  return (
    <PressableScale
      accessibilityRole="button"
      accessibilityLabel={`${restaurant.name}. ${line}`}
      onPress={onPress}
      style={styles.poster}>
      <RestaurantCover restaurant={restaurant} style={StyleSheet.absoluteFill} monogramSize={48} />
      <LinearGradient colors={SHADE} locations={[0.35, 1]} style={StyleSheet.absoluteFill} />
      <View style={styles.posterText}>
        <View style={styles.row}>
          <Text style={styles.posterName} numberOfLines={2}>
            {restaurant.name}
          </Text>
        </View>
        <Text style={styles.posterLine} numberOfLines={2}>
          {line}
        </Text>
      </View>
    </PressableScale>
  );
}

/** A pick for the "For you" row, with the reason it was picked. */
export function ForYouCard({
  restaurant,
  reason,
  onPress,
}: {
  restaurant: Restaurant;
  reason: string;
  onPress: () => void;
}) {
  return <PosterCard restaurant={restaurant} line={reason} onPress={onPress} />;
}

/** Kitchen tile for the favorites and founding rows. */
export function MiniKitchenCard({ restaurant, onPress }: { restaurant: Restaurant; onPress: () => void }) {
  return <PosterCard restaurant={restaurant} line={restaurant.chefName} onPress={onPress} />;
}

/** One dish you can order today: its photo, name and price. Opens Taste on that dish. */
export function DishTile({ item, restaurant, onPress }: { item: MenuItem; restaurant: Restaurant; onPress: () => void }) {
  return (
    <PressableScale
      accessibilityRole="button"
      accessibilityLabel={`${item.name} from ${restaurant.name}, ${formatCents(item.priceCents)}`}
      onPress={onPress}
      style={styles.tile}>
      {item.photoUri ? <Photo uri={item.photoUri} size="card" style={StyleSheet.absoluteFill} /> : null}
      <LinearGradient colors={SHADE} locations={[0.4, 1]} style={StyleSheet.absoluteFill} />
      <View style={styles.tileText}>
        <Text style={styles.tileName} numberOfLines={2} maxFontSizeMultiplier={1.2}>
          {dishTitle(item.name)}
        </Text>
        <Text style={styles.tilePrice} maxFontSizeMultiplier={1.2}>
          {formatCents(item.priceCents)}
        </Text>
      </View>
    </PressableScale>
  );
}

/** One dish in search results. */
export function DishResult({
  item,
  restaurant,
  onPress,
}: {
  item: MenuItem;
  restaurant: Restaurant;
  onPress: () => void;
}) {
  return (
    <PressableScale
      accessibilityRole="button"
      accessibilityLabel={`${item.name} from ${restaurant.name}, ${formatCents(item.priceCents)}`}
      onPress={onPress}
      style={styles.dish}>
      {item.photoUri ? (
        <Photo uri={item.photoUri} size="thumb" style={styles.dishThumb} />
      ) : (
        <View style={[styles.dishThumb, styles.dishIcon]}>
          <Icon name="silverware-variant" size={20} color={colors.gold} />
        </View>
      )}
      <View style={{ flex: 1, gap: 2 }}>
        <Text style={styles.dishName} numberOfLines={1}>
          {item.name}
        </Text>
        <Text style={styles.dishKitchen} numberOfLines={1}>
          {restaurant.name}
        </Text>
      </View>
      <Text style={styles.dishPrice}>{formatCents(item.priceCents)}</Text>
    </PressableScale>
  );
}

const SHADE = ['rgba(10,9,8,0)', 'rgba(10,9,8,0.86)'] as const;

const styles = StyleSheet.create({
  poster: { width: 168, height: 216, borderRadius: radius.lg, overflow: 'hidden', backgroundColor: colors.surface },
  posterText: { position: 'absolute', left: 14, right: 14, bottom: 13, gap: 3 },
  posterName: { fontFamily: fonts.display, fontSize: 18, lineHeight: 20, letterSpacing: -0.5, color: colors.ivory, flexShrink: 1 },
  posterLine: { fontFamily: fonts.medium, fontSize: 13, lineHeight: 17, color: 'rgba(247,244,238,0.74)' },
  tile: { width: 148, height: 192, borderRadius: radius.lg, overflow: 'hidden', backgroundColor: colors.surface },
  tileText: { position: 'absolute', left: 13, right: 13, bottom: 12, gap: 3 },
  tileName: { fontFamily: fonts.semibold, fontSize: 15, lineHeight: 18, letterSpacing: -0.3, color: colors.ivory },
  tilePrice: { fontFamily: fonts.semibold, fontSize: 13, color: colors.goldBright, fontVariant: ['tabular-nums'] },
  row: { flexDirection: 'row', alignItems: 'center', gap: 5 },
  againPhoto: { aspectRatio: 1.42, borderRadius: radius.lg, overflow: 'hidden', backgroundColor: colors.surface },
  againTop: { flexDirection: 'row', alignItems: 'baseline', gap: 6 },
  againMore: { fontFamily: fonts.semibold, fontSize: 15, color: colors.textMuted },
  againName: { flexShrink: 1, fontFamily: fonts.semibold, fontSize: 17, letterSpacing: -0.4, color: colors.ivory },
  againKitchen: { fontFamily: fonts.medium, fontSize: 14, color: colors.textMuted },
  // Sits on the photo's corner, as a button of its own.
  reorder: {
    position: 'absolute',
    top: 10,
    right: 10,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    height: 38,
    paddingHorizontal: 14,
    borderRadius: 19,
    backgroundColor: colors.ivory,
  },
  reorderText: { fontFamily: fonts.semibold, fontSize: 14, letterSpacing: -0.2, color: colors.ink },
  dish: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
    paddingVertical: 10,
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderColor: colors.border,
  },
  dishThumb: { width: 60, height: 60, borderRadius: 15 },
  dishIcon: { backgroundColor: colors.surface, alignItems: 'center', justifyContent: 'center' },
  dishName: { fontFamily: fonts.semibold, fontSize: 16, letterSpacing: -0.3, color: colors.ivory },
  dishKitchen: { fontFamily: fonts.body, fontSize: 13, color: colors.textMuted },
  dishPrice: { fontFamily: fonts.semibold, fontSize: 14, color: colors.text, fontVariant: ['tabular-nums'] },
});
