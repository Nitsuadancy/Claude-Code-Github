import { LinearGradient } from 'expo-linear-gradient';
import { router, useLocalSearchParams } from 'expo-router';
import { Pressable, ScrollView, StyleSheet, Text, useWindowDimensions, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { AddControl } from '@/components/add-control';
import { Countdown } from '@/components/countdown';
import { DateBlock } from '@/components/date-block';
import { DietaryIcons, StockNote } from '@/components/dish';
import { Icon } from '@/components/icon';
import { CartBar } from '@/components/live-bar';
import { Paper } from '@/components/material';
import { Photo } from '@/components/photo';
import { BackButton, Body, Heading, Screen } from '@/components/ui';
import { accentColor } from '@/data/accents';
import { dropItems, findDrop, formatDropDeadline, formatDropPickupShort } from '@/lib/drops';
import { formatCents } from '@/lib/money';
import { computeCartTotals } from '@/lib/pricing';
import { clockRange } from '@/lib/schedule';
import { alpha, kitchenTint } from '@/lib/tint';
import { useRestaurant, useStore, useViewer } from '@/state/store';
import { useAddToCart } from '@/state/use-add-to-cart';
import { colors, fonts, gutter, radius, spacing } from '@/theme';

/** A kitchen's drop: its own little menu, pickup window and deadline. */
export default function DropScreen() {
  const { id, kitchen } = useLocalSearchParams<{ id: string; kitchen: string }>();
  const restaurant = useRestaurant(kitchen);
  const { state, dispatch } = useStore();
  const viewer = useViewer();
  const cart = useAddToCart();
  const insets = useSafeAreaInsets();
  const { width } = useWindowDimensions();
  const drop = findDrop(restaurant, id);

  if (!restaurant || !drop) {
    return (
      <Screen style={{ padding: spacing.lg, gap: spacing.lg }}>
        <BackButton />
        <Body>That drop couldn’t be found.</Body>
      </Screen>
    );
  }

  const now = new Date();
  const open = new Date(drop.closesAt) > now && restaurant.acceptingOrders;
  const canOrder = open && viewer?.role === 'foodie';
  const items = dropItems(restaurant.menu, drop);
  const accent = accentColor(restaurant.accent);
  const inThisCart = state.cart.restaurantId === restaurant.id && state.cart.dropId === drop.id;
  const totals = computeCartTotals(inThisCart ? state.cart : { restaurantId: null, lines: [] }, restaurant.menu);
  const hero = items.find((m) => m.photoUri)?.photoUri ?? restaurant.coverUris[0];

  const tint = kitchenTint({ coverUris: hero ? [hero] : [], accent: restaurant.accent });

  return (
    <View style={{ flex: 1, backgroundColor: colors.bg }}>
      <ScrollView contentContainerStyle={{ paddingBottom: insets.bottom + 130 }}>
        <LinearGradient pointerEvents="none" colors={[tint, tint, colors.bg]} locations={[0, 0.45, 1]} style={styles.light} />
        <View style={{ width, height: HERO }}>
          {hero ? <Photo uri={hero} size="full" style={StyleSheet.absoluteFill} priority="high" /> : null}
          <LinearGradient
            colors={[alpha(tint, 0.5), alpha(tint, 0), alpha(tint, 0.6), tint]}
            locations={[0, 0.3, 0.72, 1]}
            style={StyleSheet.absoluteFill}
          />
        </View>

        <View style={styles.body}>
          <View style={{ gap: 10 }}>
            <Pressable
              accessibilityRole="link"
              accessibilityLabel={`From ${restaurant.name}. Open kitchen`}
              onPress={() => router.push({ pathname: '/restaurant/[id]', params: { id: restaurant.id } })}
              hitSlop={8}
              style={styles.kitchenRow}>
              <View style={[styles.tag, { backgroundColor: accent }]}>
                <Text style={styles.tagText} maxFontSizeMultiplier={1.2}>
                  Drop
                </Text>
              </View>
              <Text style={styles.kitchen} numberOfLines={1}>
                {restaurant.name}
              </Text>
              <Icon name="chevron-right" size={16} color={colors.textMuted} />
            </Pressable>
            <Heading size={40} style={{ letterSpacing: -1.6 }}>
              {drop.title}
            </Heading>
            {drop.note ? <Text style={styles.note}>{drop.note}</Text> : null}
          </View>

          <Paper
            sections={[
              <View key="day" style={styles.stub}>
                <DateBlock date={drop.pickupStart} now={now} size="lg" tone="ink" />
                <View style={{ flex: 1, gap: 3 }}>
                  <Text style={styles.stubTitle}>Pickup day</Text>
                  <Text style={styles.stubWhen}>
                    {clockRange(drop.pickupStart, drop.pickupEnd)}
                  </Text>
                  <Text style={styles.stubNote}>
                    {restaurant.neighborhood ? `In ${restaurant.neighborhood}. ` : ''}Made fresh for this window.
                  </Text>
                </View>
              </View>,
              <View key="cutoff" style={styles.stubFoot}>
                {open ? (
                  <>
                    <Text style={styles.stubCutoff}>{formatDropDeadline(drop, now)}</Text>
                    <Countdown to={drop.closesAt} prefix="" color={colors.inkMuted} style={styles.stubLeft} />
                  </>
                ) : (
                  <Text style={styles.stubCutoff}>Orders for this drop have closed.</Text>
                )}
              </View>,
            ]}
          />

          <View style={{ gap: 22 }}>
            {items.map((item) => {
              const q = inThisCart ? (state.cart.lines.find((l) => l.itemId === item.id)?.quantity ?? 0) : 0;
              const left = cart.remaining(restaurant, item, now, drop);
              const soldOut = !item.available || left === 0;
              return (
                <View key={item.id} style={soldOut && { opacity: 0.5 }}>
                  {item.photoUri ? <Photo uri={item.photoUri} size="card" style={styles.photo} /> : null}
                  <View style={styles.item}>
                    <View style={{ flex: 1, gap: 4 }}>
                      <Text style={styles.itemName}>{item.name}</Text>
                      <Text style={styles.price}>{item.available ? formatCents(item.priceCents) : 'Unavailable'}</Text>
                      {item.description ? <Text style={styles.description}>{item.description}</Text> : null}
                      <DietaryIcons tags={item.dietary} />
                      <StockNote remaining={item.available ? left : null} />
                    </View>
                    {canOrder && !soldOut ? (
                      <AddControl
                        name={item.name}
                        size={44}
                        quantity={q}
                        atLimit={left !== null && q >= left}
                        onAdd={() => cart.add(restaurant, item, now, drop)}
                        onChange={(quantity) => dispatch({ type: 'setCartQuantity', itemId: item.id, quantity })}
                      />
                    ) : null}
                  </View>
                </View>
              );
            })}
          </View>
          <Text style={styles.fine}>
            Drop orders are made fresh for this pickup window. {restaurant.chefName} shares the pickup address once your
            order is accepted.
          </Text>
        </View>
      </ScrollView>

      <View style={[styles.heroBar, { top: insets.top + spacing.sm }]} pointerEvents="box-none">
        <BackButton />
      </View>

      {canOrder && totals.itemCount > 0 ? (
        <View pointerEvents="box-none" style={[styles.footer, { bottom: insets.bottom + spacing.md }]}>
          <CartBar
            count={totals.itemCount}
            totalCents={totals.subtotalCents}
            kitchen={`Pickup ${formatDropPickupShort(drop, now)}`}
            onPress={() => router.navigate('/foodie/cart')}
          />
        </View>
      ) : null}
    </View>
  );
}

const HERO = 420;

const styles = StyleSheet.create({
  light: { position: 'absolute', top: 0, left: 0, right: 0, height: 1300 },
  body: { paddingHorizontal: gutter, gap: 26, marginTop: -104 },
  kitchenRow: { flexDirection: 'row', alignItems: 'center', gap: 9, alignSelf: 'flex-start', maxWidth: '100%' },
  tag: { height: 28, paddingHorizontal: 12, borderRadius: 14, justifyContent: 'center' },
  tagText: { fontFamily: fonts.bold, fontSize: 13, color: colors.onGold },
  kitchen: { fontFamily: fonts.semibold, fontSize: 16, color: colors.ivory, flexShrink: 1 },
  note: { fontFamily: fonts.medium, fontSize: 17, lineHeight: 24, color: 'rgba(247,244,238,0.84)' },
  stub: { flexDirection: 'row', alignItems: 'center', gap: spacing.md },
  stubTitle: { fontFamily: fonts.semibold, fontSize: 14, color: colors.inkGold },
  stubWhen: { fontFamily: fonts.display, fontSize: 19, lineHeight: 23, letterSpacing: -0.5, color: colors.ink },
  stubNote: { fontFamily: fonts.medium, fontSize: 13, lineHeight: 18, color: colors.inkMuted },
  stubFoot: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: spacing.md, marginVertical: -4 },
  stubCutoff: { fontFamily: fonts.semibold, fontSize: 15, color: colors.ink, flexShrink: 1 },
  stubLeft: { fontFamily: fonts.semibold, fontSize: 15, color: colors.inkGold },
  photo: { width: '100%', height: 224, borderRadius: radius.lg },
  item: { flexDirection: 'row', alignItems: 'flex-start', gap: spacing.md, paddingTop: 14 },
  itemName: { fontFamily: fonts.display, fontSize: 21, lineHeight: 25, letterSpacing: -0.6, color: colors.ivory },
  description: { fontFamily: fonts.body, fontSize: 15, lineHeight: 21, color: colors.textMuted },
  price: { fontFamily: fonts.semibold, fontSize: 16, color: colors.text, fontVariant: ['tabular-nums'] },
  fine: { fontFamily: fonts.body, fontSize: 13, lineHeight: 19, color: colors.textFaint },
  heroBar: { position: 'absolute', left: gutter, right: gutter, flexDirection: 'row' },
  footer: { position: 'absolute', left: spacing.md, right: spacing.md },
});
