import { LinearGradient } from 'expo-linear-gradient';
import { useState } from 'react';
import { ScrollView, type StyleProp, StyleSheet, Text, View, type ViewStyle } from 'react-native';

import { openBakeDays } from '@/lib/bake-days';
import { isBakeDayKitchen, orderingLine, takingOrders } from '@/lib/ordering';
import type { PhotoSize } from '@/lib/photo';
import { alpha } from '@/lib/tint';
import { colors, fonts, radius } from '@/theme';
import type { Restaurant } from '@/types';

import { ChefAvatar, FoundingMark, LicensedMark, VerifiedSeal } from './chef';
import { Glass } from './material';
import { Pop, PressableScale } from './motion';
import { Icon } from './icon';
import { Countdown } from './countdown';
import { Photo } from './photo';
import { IconCircleButton } from './ui';


/** "4.6 (128)", or "New" before the first rating. */
export function formatRating(r: Restaurant, long = false): string {
  if (r.ratingCount === 0) return 'New';
  const noun = r.ratingCount === 1 ? ' rating' : ' ratings';
  return `${r.rating.toFixed(1)} (${r.ratingCount}${long ? noun : ''})`;
}

/** Whether customers can order right now: open hours, or an open bake day. */
export function isOpenNow(r: Restaurant, now: Date): boolean {
  return takingOrders(r, now);
}

/**
 * The kitchen's first cover photo. Without one, shows an elegant gold
 * monogram on black with the logo's rays, so the feed still feels premium.
 */
export function RestaurantCover({
  restaurant,
  style,
  monogramSize = 64,
  size = 'card',
  monogram,
}: {
  restaurant: Restaurant;
  style?: StyleProp<ViewStyle>;
  monogramSize?: number;
  size?: PhotoSize;
  /** The letter on the seal; the kitchen's initial by default. */
  monogram?: string;
}) {
  const cover = restaurant.coverUris[0];
  if (cover) {
    return (
      <View style={[style, { overflow: 'hidden' }]}>
        <Photo uri={cover} size={size} style={StyleSheet.absoluteFill} />
      </View>
    );
  }
  const initial = monogram ?? (restaurant.name.trim().charAt(0).toUpperCase() || 'M');
  return (
    <LinearGradient colors={['#2A2219', '#15110D']} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={[style, styles.monogramWrap]}>
      {/* A quiet seal, like a monogram pressed into a menu card, until the chef adds photos. */}
      <View
        style={[
          styles.seal,
          { width: monogramSize * 1.5, height: monogramSize * 1.5, borderRadius: monogramSize * 0.75 },
        ]}>
        <Text style={[styles.monogram, { fontSize: monogramSize * 0.8, lineHeight: monogramSize }]}>{initial}</Text>
      </View>
    </LinearGradient>
  );
}

/** "Jamaican · Bakery" from "Jamaican • Bakery". */
function cuisineLine(r: Restaurant): string {
  return r.cuisine.replace(/\s*•\s*/g, ' · ');
}

/** The kitchen's ordering status on frosted glass, for the corner of a photo. */
export function StatusPill({ label, open }: { label: string; open: boolean }) {
  return (
    <Glass style={styles.status} intensity={44}>
      <View style={[styles.statusDot, { backgroundColor: open ? colors.success : colors.textMuted }]} />
      <Text style={styles.statusText} maxFontSizeMultiplier={1.2} numberOfLines={1}>
        {label}
      </Text>
    </Glass>
  );
}

/** Up to two more photos for the side of a kitchen's card: its dishes first, then its other covers. */
export function sidePhotos(r: Restaurant): string[] {
  const seen = new Set([r.coverUris[0]]);
  const out: string[] = [];
  for (const uri of [...r.menu.filter((m) => m.available).map((m) => m.photoUri), ...r.coverUris]) {
    if (uri && !seen.has(uri) && out.length < 2) {
      seen.add(uri);
      out.push(uri);
    }
  }
  return out;
}

/** Feed entry: the cover beside two of the kitchen's dishes, then who cooks, where, and how it's rated. */
export function RestaurantCard({
  restaurant,
  favorite,
  onPress,
  onToggleFavorite,
  now,
  monogram,
}: {
  restaurant: Restaurant;
  favorite: boolean;
  onPress: () => void;
  onToggleFavorite: () => void;
  now: Date;
  /** For the setup preview before the kitchen has a name. */
  monogram?: string;
}) {
  const next = isBakeDayKitchen(restaurant) && restaurant.acceptingOrders ? openBakeDays(restaurant, now)[0] : undefined;
  const closingSoon = next && new Date(next.closesAt).getTime() - now.getTime() < 24 * 3_600_000 ? next : undefined;
  const open = isOpenNow(restaurant, now);
  const side = sidePhotos(restaurant);
  // The heart sits beside the card's main button, not inside it, so screen
  // readers and browsers treat them as two separate controls.
  return (
    <View>
      <PressableScale
        accessibilityRole="button"
        accessibilityLabel={`${restaurant.name}, ${restaurant.cuisine}, ${formatRating(restaurant, true)}, ${open ? 'open now' : 'closed'}`}
        scaleTo={0.98}
        onPress={onPress}>
        <View style={styles.mosaic}>
          <RestaurantCover restaurant={restaurant} style={styles.mosaicMain} monogram={monogram} />
          {side.length ? (
            <View style={styles.mosaicSide}>
              {side.map((uri) => (
                <Photo key={uri} uri={uri} size="thumb" style={styles.mosaicTile} />
              ))}
            </View>
          ) : null}
          <View style={styles.statusPosition}>
            <StatusPill label={orderingLine(restaurant, now)} open={open} />
          </View>
        </View>
        <View style={styles.info}>
          <ChefAvatar name={restaurant.chefName || 'M'} photoUri={restaurant.chefPhotoUri} size={42} />
          <View style={{ flex: 1, gap: 2 }}>
            <View style={styles.nameRow}>
              <Text style={[styles.name, { flexShrink: 1 }]} numberOfLines={1}>
                {restaurant.name}
              </Text>
              {restaurant.verified ? <VerifiedSeal /> : null}
            </View>
            <Text style={styles.byline} numberOfLines={1}>
              {[restaurant.chefName, restaurant.neighborhood].filter(Boolean).join(' · ')}
            </Text>
            <View style={styles.metaRow}>
              {closingSoon ? (
                // In the last day before orders close, the countdown matters more than the cuisine.
                <Countdown to={closingSoon.closesAt} prefix="Orders close in " color={colors.textMuted} />
              ) : (
                <Text style={styles.meta} numberOfLines={1}>
                  {cuisineLine(restaurant)}
                </Text>
              )}
              {restaurant.founding ? <FoundingMark /> : null}
              {restaurant.licensed ? <LicensedMark /> : null}
            </View>
          </View>
          <View style={styles.rating} accessible={false}>
            <Icon name="star" size={13} color={colors.gold} />
            <Text style={styles.ratingText}>{restaurant.ratingCount ? restaurant.rating.toFixed(1) : 'New'}</Text>
          </View>
        </View>
      </PressableScale>
      <View style={styles.heartPosition}>
        <IconCircleButton
          icon="heart-outline"
          size={38}
          label={favorite ? `Remove ${restaurant.name} from favorites` : `Add ${restaurant.name} to favorites`}
          onPress={onToggleFavorite}>
          <Pop trigger={favorite}>
            <Icon name={favorite ? 'heart' : 'heart-outline'} size={18} color={favorite ? colors.gold : colors.ivory} />
          </Pop>
        </IconCircleButton>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  mosaic: { flexDirection: 'row', gap: 3, height: 228, borderRadius: radius.lg, overflow: 'hidden', backgroundColor: colors.bg },
  mosaicMain: { flex: 2, height: '100%' },
  mosaicSide: { flex: 1, gap: 3 },
  mosaicTile: { flex: 1, width: '100%' },
  status: { flexDirection: 'row', alignItems: 'center', gap: 7, paddingHorizontal: 12, height: 32, overflow: 'hidden', maxWidth: '100%' },
  statusDot: { width: 7, height: 7, borderRadius: 4 },
  statusText: { fontFamily: fonts.semibold, fontSize: 13, letterSpacing: -0.1, color: colors.ivory, flexShrink: 1 },
  statusPosition: { position: 'absolute', top: 12, left: 12, right: 64, flexDirection: 'row' },
  heartPosition: { position: 'absolute', top: 10, right: 10 },
  monogramWrap: { alignItems: 'center', justifyContent: 'center', overflow: 'hidden' },
  seal: { borderWidth: 1, borderColor: colors.hairline, alignItems: 'center', justifyContent: 'center' },
  monogram: { fontFamily: fonts.display, color: colors.gold },
  info: { flexDirection: 'row', alignItems: 'flex-start', gap: 12, paddingTop: 14 },
  name: { fontFamily: fonts.display, fontSize: 19, letterSpacing: -0.5, color: colors.ivory },
  nameRow: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  byline: { fontFamily: fonts.medium, fontSize: 14, color: colors.textMuted },
  metaRow: { flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', columnGap: 10, rowGap: 3, marginTop: 1 },
  meta: { fontFamily: fonts.medium, fontSize: 13, color: colors.textMuted },
  rating: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: 9,
    height: 28,
    borderRadius: 14,
    backgroundColor: colors.veil,
  },
  ratingText: { fontFamily: fonts.semibold, fontSize: 13, color: colors.ivory, fontVariant: ['tabular-nums'] },
});

/**
 * Kitchen hero: swipe between up to three cover photos, with gold dots.
 * Falls back to the single cover (or monogram) when there's only one.
 * The dots sit near the top, at `dotsTop`, so they never cross the kitchen's name.
 */
export function CoverGallery({
  restaurant,
  width,
  height,
  dotsTop,
  tint = colors.bg,
}: {
  restaurant: Restaurant;
  width: number;
  height: number;
  dotsTop: number;
  /** The page color the photo fades into. */
  tint?: string;
}) {
  const [index, setIndex] = useState(0);
  const covers = restaurant.coverUris;
  // Fade into the page background; drawn under the dots so they stay visible.
  const fade = (
    <LinearGradient
      pointerEvents="none"
      colors={[alpha(tint, 0.5), alpha(tint, 0), alpha(tint, 0.62), tint]}
      locations={[0, 0.3, 0.72, 1]}
      style={StyleSheet.absoluteFill}
    />
  );
  if (covers.length <= 1) {
    return (
      <View style={{ width, height }}>
        <RestaurantCover restaurant={restaurant} style={{ width, height }} monogramSize={120} size="full" />
        {fade}
      </View>
    );
  }
  return (
    <View style={{ width, height }}>
      <ScrollView
        horizontal
        pagingEnabled
        showsHorizontalScrollIndicator={false}
        onMomentumScrollEnd={(e) => setIndex(Math.round(e.nativeEvent.contentOffset.x / width))}
        onScroll={(e) => setIndex(Math.round(e.nativeEvent.contentOffset.x / width))}
        scrollEventThrottle={64}
        accessibilityLabel={`Photo ${index + 1} of ${covers.length}`}>
        {covers.map((uri, i) => (
          <Photo key={uri} uri={uri} size="full" priority={i === 0 ? 'high' : 'low'} style={{ width, height }} />
        ))}
      </ScrollView>
      {fade}
      <View style={[galleryStyles.dots, { top: dotsTop }]} pointerEvents="none">
        {covers.map((uri, i) => (
          <View key={uri} style={[galleryStyles.dot, i === index && galleryStyles.dotOn]} />
        ))}
      </View>
    </View>
  );
}

const galleryStyles = StyleSheet.create({
  dots: {
    position: 'absolute',
    left: 0,
    right: 0,
    flexDirection: 'row',
    justifyContent: 'center',
    gap: 6,
  },
  dot: { width: 6, height: 6, borderRadius: 3, backgroundColor: 'rgba(255,245,224,0.45)' },
  dotOn: { width: 22, backgroundColor: colors.gold },
});
