import { LinearGradient } from 'expo-linear-gradient';
import { router } from 'expo-router';
import { useRef, useState } from 'react';
import { FlatList, Pressable, StyleSheet, Text, useWindowDimensions, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import Svg, { Circle, Defs, Ellipse, RadialGradient, Rect, Stop, Text as SvgText } from 'react-native-svg';

import { Icon } from '@/components/icon';
import { Glass } from '@/components/material';
import { PressableScale, Pulse, SpringIn } from '@/components/motion';
import { CouldNotLoad } from '@/components/could-not-load';
import { Page } from '@/components/page';
import { Skeleton } from '@/components/skeleton';
import { RestaurantCover } from '@/components/restaurant-card';
import { BackButton, GoldButton, Heading } from '@/components/ui';
import { LANDMARK_LAKES, type LatLng, project, separate } from '@/lib/geo';
import * as haptics from '@/lib/haptics';
import { driveBetween, nearbyKitchens, userPlace } from '@/lib/location';
import { orderingLine } from '@/lib/ordering';
import { canOrderFrom } from '@/lib/taste';
import { useAllRestaurants, useKitchenLoad, useViewer } from '@/state/store';
import { colors, fonts, gutter, radius, shadow } from '@/theme';
import type { Restaurant } from '@/types';

type Near = ReturnType<typeof nearbyKitchens<Restaurant>>[number];

const PIN = 54;
const PIN_ON = 72;
const CARD_HEIGHT = 132;
const CARD_GAP = 12;

/**
 * Kitchens near you on a quiet map of the area: each pin is the kitchen's own
 * food, in its neighborhood (never at its address), and you're the ivory dot.
 * Cards along the bottom and the pins stay in step. Drive times are rough
 * estimates between neighborhood centers.
 */
export default function KitchenMap() {
  const all = useAllRestaurants();
  const { width, height } = useWindowDimensions();
  const insets = useSafeAreaInsets();
  const [now] = useState(() => new Date());
  const [at, setAt] = useState(0);
  const cards = useRef<FlatList<Near>>(null);
  const here = userPlace(useViewer());
  const kitchenLoad = useKitchenLoad();

  // Kitchens within reach, nearest first; each sits at its neighborhood's (or ZIP's) center.
  const kitchens = nearbyKitchens(
    all.filter((r) => r.status === 'live'),
    here,
  );

  if (!kitchens.length && kitchenLoad !== 'ready') {
    return (
      <Page title={kitchenLoad === 'loading' ? `Finding kitchens near ${here.label}` : 'Kitchens near you'}>
        {kitchenLoad === 'loading' ? <Skeleton rounded={34} style={{ aspectRatio: 0.8 }} /> : <CouldNotLoad />}
      </Page>
    );
  }
  if (!kitchens.length) {
    return (
      <Page title={`No kitchens near ${here.label} yet`} intro="Manna is growing one home cook at a time.">
        <GoldButton title="Change your area" variant="outline" onPress={() => router.push('/location')} />
      </Page>
    );
  }

  const cardWidth = Math.min(330, width - 72);
  const step = cardWidth + CARD_GAP;
  const top = insets.top + 128;
  const bottom = Math.max(insets.bottom, 16) + CARD_HEIGHT + 60;
  const mapHeight = height - top - bottom;
  const inMap = project([...kitchens.map((k) => k.place), here], width, mapHeight, 58);
  const toScreen = (p: LatLng) => {
    const { x, y } = inMap(p);
    return { x, y: y + top };
  };
  const you = toScreen(here);
  // You take a spot too, so no pin covers it.
  const [youAt, ...pins] = separate([you, ...kitchens.map((k) => toScreen(k.place))], PIN + 12, {
    left: 40,
    right: width - 40,
    top: top + 12,
    bottom: height - bottom - 24,
  });

  // The map's scale, measured with a one-kilometre step north (one degree of latitude is about 110.6 km).
  const pxPerKm = Math.abs(toScreen(here).y - toScreen({ lat: here.lat + 1 / 110.574, lng: here.lng }).y);
  const mile = pxPerKm * 1.609;

  const select = (i: number) => {
    haptics.tap();
    setAt(i);
    cards.current?.scrollToOffset({ offset: i * step, animated: true });
  };
  const open = (r: Restaurant) => router.push({ pathname: '/restaurant/[id]', params: { id: r.id } });

  return (
    <View style={styles.root}>
      <Svg width={width} height={height} style={StyleSheet.absoluteFill}>
        <Defs>
          <RadialGradient id="glow" cx={youAt.x} cy={youAt.y} r={height * 0.5} gradientUnits="userSpaceOnUse">
            <Stop offset="0" stopColor="#5A3A1C" stopOpacity={0.62} />
            <Stop offset="0.55" stopColor="#2A1C10" stopOpacity={0.5} />
            <Stop offset="1" stopColor={colors.bg} stopOpacity={0} />
          </RadialGradient>
        </Defs>
        <Rect width={width} height={height} fill="url(#glow)" />
        {pxPerKm > 0
          ? LANDMARK_LAKES.map((lake) => {
              const p = toScreen(lake.center);
              const r = Math.max(5, lake.radiusKm * pxPerKm);
              return <Ellipse key={lake.name} cx={p.x} cy={p.y} rx={r * 1.15} ry={r * 0.85} fill={LAKE} />;
            })
          : null}
        {mile > 14
          ? [1, 2, 3, 4, 5].map((n) => (
              <Circle key={n} cx={youAt.x} cy={youAt.y} r={mile * n} fill="none" stroke="rgba(247,244,238,0.1)" strokeWidth={1} />
            ))
          : null}
        {mile > 40 ? (
          <SvgText x={youAt.x} y={youAt.y - mile - 5} fill={colors.textMuted} fontSize={12} fontFamily={fonts.medium} textAnchor="middle">
            1 mile
          </SvgText>
        ) : null}
      </Svg>

      <View style={[styles.you, { left: youAt.x - 11, top: youAt.y - 11 }]} accessible accessibilityLabel="You are here">
        <Pulse size={22} color={colors.ivory}>
          <View style={styles.youDot} />
        </Pulse>
      </View>

      {kitchens.map(({ r }, i) => {
        const on = i === at;
        const size = on ? PIN_ON : PIN;
        return (
          <Pressable
            key={r.id}
            accessibilityRole="button"
            accessibilityLabel={`${r.name}, ${r.neighborhood}`}
            accessibilityState={{ selected: on }}
            onPress={() => (on ? open(r) : select(i))}
            style={[styles.pin, { left: pins[i].x - size / 2, top: pins[i].y - size / 2, width: size, height: size, zIndex: on ? 5 : 2 }]}>
            <SpringIn key={on ? 'on' : 'off'} from={on ? 0.75 : 1} style={{ flex: 1 }}>
              <RestaurantCover
                restaurant={r}
                style={[styles.pinPhoto, { borderRadius: size / 2 }, on && { borderColor: colors.gold }]}
                monogramSize={22}
                size="thumb"
              />
            </SpringIn>
            <View style={[styles.status, { backgroundColor: canOrderFrom(r, now) ? colors.success : colors.textFaint }]} />
            {on ? (
              <View style={styles.areaWrap} pointerEvents="none">
                <Text style={styles.area} numberOfLines={1} maxFontSizeMultiplier={1.2}>
                  {r.neighborhood || r.areaCode}
                </Text>
              </View>
            ) : null}
          </Pressable>
        );
      })}

      <LinearGradient
        colors={[colors.bg, 'rgba(10,9,8,0)']}
        style={[styles.topFade, { height: top }]}
        pointerEvents="none"
      />
      <View style={[styles.bar, { top: insets.top + 8 }]} pointerEvents="box-none">
        <BackButton />
        <View style={{ gap: 2 }}>
          <Heading size={26}>Kitchens near you</Heading>
          <Text style={styles.from}>
            {kitchens.length} around {here.label}
          </Text>
        </View>
      </View>

      <FlatList
        ref={cards}
        horizontal
        data={kitchens}
        keyExtractor={({ r }) => r.id}
        showsHorizontalScrollIndicator={false}
        snapToInterval={step}
        decelerationRate="fast"
        scrollEventThrottle={32}
        onScroll={(e) => {
          const i = Math.max(0, Math.min(kitchens.length - 1, Math.round(e.nativeEvent.contentOffset.x / step)));
          if (i !== at) setAt(i);
        }}
        style={[styles.cards, { bottom: Math.max(insets.bottom, 16) + 8 }]}
        contentContainerStyle={{ paddingLeft: gutter, paddingRight: width - cardWidth - gutter, gap: CARD_GAP }}
        renderItem={({ item: { r, place }, index }) => (
          <PressableScale
            accessibilityRole="button"
            accessibilityLabel={`${r.name}. ${orderingLine(r, now)}. ${driveBetween(here, place) ?? ''}`}
            onPress={() => open(r)}
            scaleTo={0.98}
            style={{ width: cardWidth, opacity: index === at ? 1 : 0.75 }}>
            <Glass style={styles.card} round={radius.xl}>
              <RestaurantCover restaurant={r} style={styles.cardPhoto} monogramSize={34} size="card" />
              <View style={{ flex: 1, gap: 4 }}>
                <Text style={styles.name} numberOfLines={2} maxFontSizeMultiplier={1.2}>
                  {r.name}
                </Text>
                <Text
                  style={[styles.line, canOrderFrom(r, now) && { color: colors.success }]}
                  numberOfLines={1}
                  maxFontSizeMultiplier={1.2}>
                  {orderingLine(r, now)}
                </Text>
                <Text style={styles.drive} numberOfLines={1} maxFontSizeMultiplier={1.2}>
                  {driveBetween(here, place)}
                </Text>
              </View>
              <Icon name="chevron-right" size={20} color={colors.textMuted} />
            </Glass>
          </PressableScale>
        )}
      />
    </View>
  );
}

/** Lakes are a cool, quiet tint so the food stays the focus. */
const LAKE = 'rgba(110, 150, 178, 0.2)';

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: colors.bg, overflow: 'hidden' },
  topFade: { position: 'absolute', top: 0, left: 0, right: 0 },
  bar: { position: 'absolute', left: 16, right: 16, flexDirection: 'row', alignItems: 'center', gap: 14 },
  from: { fontFamily: fonts.medium, fontSize: 15, color: colors.textMuted },
  you: { position: 'absolute', width: 22, height: 22, zIndex: 3, alignItems: 'center', justifyContent: 'center' },
  youDot: { width: 16, height: 16, borderRadius: 8, backgroundColor: colors.ivory, borderWidth: 3, borderColor: colors.bg },
  pin: { ...shadow, position: 'absolute' },
  pinPhoto: { flex: 1, borderWidth: 3, borderColor: colors.ivory, overflow: 'hidden' },
  status: { position: 'absolute', right: 1, bottom: 1, width: 15, height: 15, borderRadius: 8, borderWidth: 3, borderColor: colors.bg },
  // The chosen pin says which neighborhood it's in; the rest stay quiet.
  areaWrap: { position: 'absolute', top: PIN_ON + 6, left: -70, right: -70, alignItems: 'center' },
  area: {
    overflow: 'hidden',
    paddingHorizontal: 11,
    paddingVertical: 5,
    borderRadius: radius.pill,
    backgroundColor: colors.ivory,
    fontFamily: fonts.semibold,
    fontSize: 13,
    color: colors.ink,
  },
  cards: { position: 'absolute', left: 0, right: 0, height: CARD_HEIGHT, flexGrow: 0 },
  card: { height: CARD_HEIGHT, flexDirection: 'row', alignItems: 'center', gap: 14, padding: 12, overflow: 'hidden' },
  cardPhoto: { width: 108, height: 108, borderRadius: 24, overflow: 'hidden' },
  name: { fontFamily: fonts.display, fontSize: 20, lineHeight: 23, letterSpacing: -0.6, color: colors.ivory },
  line: { fontFamily: fonts.semibold, fontSize: 14, color: colors.textMuted },
  drive: { fontFamily: fonts.medium, fontSize: 14, color: colors.textMuted },
});
