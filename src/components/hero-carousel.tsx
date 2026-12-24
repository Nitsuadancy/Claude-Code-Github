import { Image } from 'expo-image';
import { LinearGradient } from 'expo-linear-gradient';
import { useState } from 'react';
import { Animated, Platform, Pressable, StyleSheet, Text, View } from 'react-native';

import { formatCents } from '@/lib/money';
import { photoSource } from '@/lib/photo';
import { dishTitle } from '@/lib/typography';
import { colors, fonts, radius, spacing } from '@/theme';
import type { Restaurant } from '@/types';

import { ChefAvatar, VerifiedSeal } from './chef';
import { Icon } from './icon';
import { Glass } from './material';
import { NATIVE_DRIVER, usePressScale } from './motion';
import { Photo } from './photo';
import { RestaurantCover, StatusPill } from './restaurant-card';
import Reanimated from 'react-native-reanimated';

const GAP = 12;
/** How far each photo drifts inside its card as you swipe. */
const DRIFT = 36;

/** Card width and the distance between cards, for a given screen width. */
export function deckSize(width: number) {
  const card = Math.min(width - 48, 420);
  return { card, step: card + GAP };
}

/**
 * The light behind the top of home: each featured kitchen's photo, blurred to
 * pure color, crossfading as you swipe from one kitchen to the next.
 */
export function HeroGlow({
  restaurants,
  scrollX,
  step,
  height,
}: {
  restaurants: Restaurant[];
  scrollX: Animated.Value;
  step: number;
  height: number;
}) {
  return (
    <View pointerEvents="none" style={[styles.glow, { height }]}>
      {restaurants.map((r, i) => {
        const uri = r.coverUris[0];
        if (!uri) return null;
        const opacity = scrollX.interpolate({
          inputRange: [(i - 1) * step, i * step, (i + 1) * step],
          outputRange: [0, 0.62, 0],
          extrapolate: 'clamp',
        });
        return (
          <Animated.View key={r.id} style={[styles.glowLayer, { opacity }]}>
            <Image
              source={photoSource(uri, 'thumb')}
              style={StyleSheet.absoluteFill}
              contentFit="cover"
              blurRadius={Platform.OS === 'web' ? 60 : 40}
              transition={0}
            />
          </Animated.View>
        );
      })}
      <LinearGradient
        colors={['rgba(10,9,8,0.35)', 'rgba(10,9,8,0.35)', 'rgba(10,9,8,0.72)', colors.bg]}
        locations={[0, 0.35, 0.72, 1]}
        style={StyleSheet.absoluteFill}
      />
    </View>
  );
}

/** Featured kitchens as a deck of tall cards. Swipe between them; tap to open. */
export function HeroDeck({
  restaurants,
  scrollX,
  width,
  height,
  label,
  isOpen,
  onOpen,
}: {
  restaurants: Restaurant[];
  scrollX: Animated.Value;
  /** The screen's width; the next card peeks in from the edge. */
  width: number;
  height: number;
  /** The status line on each card, e.g. "Bake day Fri". */
  label: (r: Restaurant) => string;
  isOpen: (r: Restaurant) => boolean;
  onOpen: (r: Restaurant) => void;
}) {
  const [index, setIndex] = useState(0);
  const { card, step } = deckSize(width);
  const side = (width - card) / 2;
  return (
    <View style={{ gap: spacing.md }}>
      <Animated.ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        snapToInterval={step}
        decelerationRate="fast"
        disableIntervalMomentum
        scrollEventThrottle={16}
        contentContainerStyle={{ paddingHorizontal: side, gap: GAP }}
        onScroll={Animated.event([{ nativeEvent: { contentOffset: { x: scrollX } } }], {
          useNativeDriver: NATIVE_DRIVER,
          listener: (e: { nativeEvent: { contentOffset: { x: number } } }) => {
            const next = Math.max(0, Math.min(restaurants.length - 1, Math.round(e.nativeEvent.contentOffset.x / step)));
            if (next !== index) setIndex(next);
          },
        })}>
        {restaurants.map((r, i) => (
          <HeroCard
            key={r.id}
            restaurant={r}
            width={card}
            height={height}
            label={label(r)}
            open={isOpen(r)}
            first={i === 0}
            drift={scrollX.interpolate({
              inputRange: [(i - 1) * step, i * step, (i + 1) * step],
              outputRange: [-DRIFT, 0, DRIFT],
              extrapolate: 'clamp',
            })}
            onPress={() => onOpen(r)}
          />
        ))}
      </Animated.ScrollView>
      {restaurants.length > 1 ? (
        <View style={styles.dots} accessibilityElementsHidden importantForAccessibility="no-hide-descendants">
          {restaurants.map((r, i) => (
            <View key={r.id} style={[styles.dot, i === index && styles.dotOn]} />
          ))}
        </View>
      ) : null}
    </View>
  );
}

function HeroCard({
  restaurant: r,
  width,
  height,
  label,
  open,
  first,
  drift,
  onPress,
}: {
  restaurant: Restaurant;
  width: number;
  height: number;
  label: string;
  open: boolean;
  first: boolean;
  drift: Animated.AnimatedInterpolation<number>;
  onPress: () => void;
}) {
  const press = usePressScale(0.98);
  const signature = r.menu.find((m) => m.id === r.signatureItemId && m.available);
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={`${r.name}, ${r.chefName}. ${label}. ${signature ? `Known for ${signature.name}. ` : ''}Open kitchen`}
      onPress={onPress}
      onPressIn={press.onPressIn}
      onPressOut={press.onPressOut}>
      <Reanimated.View style={[styles.card, { width, height }, press.style]}>
        {r.coverUris[0] ? (
          <Animated.View style={[styles.photo, { transform: [{ translateX: drift }] }]}>
            <Photo uri={r.coverUris[0]} size="full" priority={first ? 'high' : 'normal'} style={StyleSheet.absoluteFill} />
          </Animated.View>
        ) : (
          <RestaurantCover restaurant={r} style={StyleSheet.absoluteFill} monogramSize={96} />
        )}
        <LinearGradient
          colors={['rgba(10,9,8,0.28)', 'rgba(10,9,8,0)', 'rgba(10,9,8,0.18)', 'rgba(10,9,8,0.88)']}
          locations={[0, 0.25, 0.48, 0.92]}
          style={StyleSheet.absoluteFill}
        />
        <View style={styles.top}>
          <StatusPill label={label} open={open} />
        </View>
        <View style={styles.caption}>
          <View style={{ gap: 8 }}>
            <Text style={styles.name} maxFontSizeMultiplier={1.2} numberOfLines={2}>
              {r.name}
            </Text>
            <View style={styles.byline}>
              <ChefAvatar name={r.chefName} photoUri={r.chefPhotoUri} size={26} />
              <Text style={styles.bylineText} maxFontSizeMultiplier={1.3} numberOfLines={1}>
                {r.chefName}
                {r.neighborhood ? ` · ${r.neighborhood}` : ''}
              </Text>
              {r.verified ? <VerifiedSeal size={15} /> : null}
            </View>
          </View>
          {signature ? (
            <Glass style={styles.dish} round={radius.md}>
              {signature.photoUri ? <Photo uri={signature.photoUri} size="thumb" style={styles.dishPhoto} /> : null}
              <View style={{ flex: 1, gap: 1 }}>
                <Text style={styles.dishLabel} maxFontSizeMultiplier={1.2}>
                  Known for
                </Text>
                <Text style={styles.dishName} maxFontSizeMultiplier={1.2} numberOfLines={2}>
                  {dishTitle(signature.name)}
                </Text>
              </View>
              <Text style={styles.dishPrice} maxFontSizeMultiplier={1.2}>
                {formatCents(signature.priceCents)}
              </Text>
              <Icon name="chevron-right" size={16} color={colors.textMuted} />
            </Glass>
          ) : null}
        </View>
      </Reanimated.View>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  glow: { position: 'absolute', top: 0, left: 0, right: 0, overflow: 'hidden' },
  // Larger than the page so the blur never shows an edge.
  glowLayer: { position: 'absolute', top: -90, left: -90, right: -90, bottom: -90 },
  card: { borderRadius: radius.xl, overflow: 'hidden', backgroundColor: colors.surface },
  photo: { position: 'absolute', top: 0, bottom: 0, left: -DRIFT, right: -DRIFT },
  top: { position: 'absolute', top: spacing.md, left: spacing.md, right: spacing.md, flexDirection: 'row' },
  caption: { position: 'absolute', left: spacing.md, right: spacing.md, bottom: spacing.md, gap: spacing.md },
  name: {
    fontFamily: fonts.display,
    fontSize: 38,
    lineHeight: 40,
    letterSpacing: -1.3,
    color: colors.ivory,
    paddingHorizontal: 4,
  },
  byline: { flexDirection: 'row', alignItems: 'center', gap: 8, paddingHorizontal: 4 },
  bylineText: { fontFamily: fonts.medium, fontSize: 15, color: 'rgba(247,244,238,0.86)', flexShrink: 1 },
  dish: { flexDirection: 'row', alignItems: 'center', gap: 12, padding: 8, paddingRight: 12, overflow: 'hidden' },
  dishPhoto: { width: 46, height: 46, borderRadius: 11 },
  dishLabel: { fontFamily: fonts.medium, fontSize: 12, color: 'rgba(247,244,238,0.66)' },
  dishName: { fontFamily: fonts.semibold, fontSize: 15, letterSpacing: -0.2, color: colors.ivory },
  dishPrice: { fontFamily: fonts.semibold, fontSize: 15, color: colors.ivory, fontVariant: ['tabular-nums'] },
  dots: { flexDirection: 'row', justifyContent: 'center', gap: 6 },
  dot: { width: 6, height: 6, borderRadius: 3, backgroundColor: 'rgba(247,244,238,0.22)' },
  dotOn: { width: 20, backgroundColor: colors.ivory },
});
