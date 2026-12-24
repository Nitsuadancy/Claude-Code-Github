import { LinearGradient } from 'expo-linear-gradient';
import { router, useScrollToTop } from 'expo-router';
import { type ComponentRef, useRef, useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { AddControl } from '@/components/add-control';
import { Countdown } from '@/components/countdown';
import { DateBlock } from '@/components/date-block';
import { CartAllergyWarning } from '@/components/diet';
import { EmptyState } from '@/components/empty-state';
import { Icon } from '@/components/icon';
import { Ambient } from '@/components/material';
import { Photo } from '@/components/photo';
import { isOpenNow, RestaurantCover } from '@/components/restaurant-card';
import { TAB_BAR_SPACE } from '@/components/tab-bar';
import { OptionSheet } from '@/components/option-sheet';
import { SwipeToRemove } from '@/components/swipe-to-remove';
import { Ticket } from '@/components/ticket';
import {
  Body,
  GoldButton,
  Heading,
  PickerField,
  Screen,
  TextField,
} from '@/components/ui';
import { notify } from '@/lib/alert';
import * as haptics from '@/lib/haptics';
import { allergenConflicts } from '@/lib/diet';
import { remainingToday } from '@/lib/limits';
import { formatCents } from '@/lib/money';
import { estimateReadyAt } from '@/lib/orders';
import { findDrop, formatDropDeadline } from '@/lib/drops';
import { applyCode, describeCode, normalizeCode } from '@/lib/discounts';
import { computeCartTotals, kitchenFee, kitchenFeeRate, movementFee, MOVEMENT_FEE_TERMS, TIP_RATES, tipFor } from '@/lib/pricing';
import { bakeDayDate, formatBakeDay, formatCutoff, openBakeDays } from '@/lib/bake-days';
import { isBakeDayKitchen } from '@/lib/ordering';
import { availableSlots, clockRange, formatSlot, midSentence } from '@/lib/schedule';
import { newId } from '@/lib/validation';
import { placeOrder as placeRemoteOrder } from '@/lib/remote/api';
import { registerForPush } from '@/lib/push';
import { CHECKOUT_PAYMENT_NOTE, payForOrder } from '@/lib/remote/pay';
import { supabase } from '@/lib/supabase';
import { temptingPhotos } from '@/lib/taste';
import { useAllRestaurants, useRestaurant, useServerRefresh, useStore } from '@/state/store';
import { useAccountGate } from '@/lib/use-account-gate';
import { dishTitle } from '@/lib/typography';
import { colors, fonts, gutter, radius, spacing } from '@/theme';

export default function Cart() {
  const { state, dispatch } = useStore();
  const needAccount = useAccountGate();
  const insets = useSafeAreaInsets();
  const scroll = useRef<ComponentRef<typeof ScrollView>>(null);
  useScrollToTop(scroll);
  const restaurant = useRestaurant(state.cart.restaurantId ?? undefined);
  const kitchens = useAllRestaurants();
  const [when, setWhen] = useState<'asap' | 'later'>('asap');
  const [slot, setSlot] = useState<string | null>(null);
  const [slotSheet, setSlotSheet] = useState(false);
  const [note, setNote] = useState('');
  const [tipRate, setTipRate] = useState(0);
  const [bakeDayStart, setBakeDayStart] = useState<string | null>(null);
  const [placing, setPlacing] = useState(false);
  const refreshFromServer = useServerRefresh();
  const [codeOpen, setCodeOpen] = useState(false);
  const [codeText, setCodeText] = useState('');
  const [applied, setApplied] = useState<string | null>(null);
  const [codeError, setCodeError] = useState<string | null>(null);

  if (!restaurant || state.cart.lines.length === 0) {
    return (
      <Screen edges={['top']} style={styles.empty}>
        <EmptyState
          art="bag"
          photos={temptingPhotos(kitchens)}
          title="Your cart is empty"
          body="Find a kitchen you love and add a few dishes."
          action={{ title: 'Browse kitchens', onPress: () => router.navigate('/foodie') }}
        />
      </Screen>
    );
  }

  const totals = computeCartTotals(state.cart, restaurant.menu);
  const tip = tipFor(totals.subtotalCents, tipRate);
  // A discount code comes off the food; the movement fee is worked out on what's left.
  const codeResult =
    applied && state.user
      ? applyCode(restaurant, applied, totals.subtotalCents, state.user.id, state.orders, new Date())
      : null;
  const discount = codeResult?.ok ? codeResult.discountCents : 0;
  const foodCents = totals.subtotalCents - discount;
  const feeCents = movementFee(foodCents);
  const grandTotal = foodCents + feeCents + tip;
  const hasCodes = (restaurant.discountCodes ?? []).some((c) => !c.paused);
  const tryCode = () => {
    if (!state.user || !codeText.trim()) return;
    const result = applyCode(restaurant, codeText, totals.subtotalCents, state.user.id, state.orders, new Date());
    if (result.ok) {
      haptics.success();
      setApplied(result.code.code);
      setCodeError(null);
      setCodeOpen(false);
    } else {
      setCodeError(result.error);
    }
  };
  const avoid = state.user?.avoidAllergens ?? [];
  const risky = totals.lines
    .filter((line) => {
      const item = restaurant.menu.find((m) => m.id === line.itemId);
      return item ? allergenConflicts(item, avoid).length > 0 : false;
    })
    .map((line) => line.name);
  const now = new Date();
  const open = isOpenNow(restaurant, now);
  const slots = availableSlots(restaurant, now);
  const mode = open ? when : 'later';
  const chosen = slot && slots.includes(slot) ? slot : (slots[0] ?? null);
  // Bake-day kitchens: the customer picks which upcoming bake day to pick up on.
  // A drop cart is picked up in the drop's own window; there's nothing to choose.
  const drop = findDrop(restaurant, state.cart.dropId);
  const bakeDayKitchen = !drop && isBakeDayKitchen(restaurant);
  const bakeDays = bakeDayKitchen && restaurant.acceptingOrders ? openBakeDays(restaurant, now).slice(0, 4) : [];
  const bakeDay = bakeDays.find((b) => b.pickupStart === bakeDayStart) ?? bakeDays[0];
  // Mid-sentence the name keeps its initial's period ("Rosa M. bakes"); at a sentence end it drops it to avoid "M..".
  const chefFirst = restaurant.chefName;
  const chefAtEnd = restaurant.chefName.replace(/\.$/, '');

  const placeOrder = async () => {
    const user = state.user;
    // Guests sign in here and come straight back to this cart.
    if (needAccount('Sign in to place your order') || !user) return;
    if (state.cart.dropId && (!drop || new Date(drop.closesAt) <= new Date())) {
      notify('Drop closed', `Orders for this drop from ${restaurant.name} have closed.`);
      return;
    }
    if (bakeDayKitchen && !bakeDay) {
      notify('Orders closed', `${restaurant.name} isn’t taking orders for an upcoming bake day right now.`);
      return;
    }
    if (!drop && !bakeDayKitchen && mode === 'later' && !chosen) {
      notify('No times available', `${restaurant.name} isn’t taking orders for the next two days.`);
      return;
    }
    const placedAt = new Date();
    const scheduledFor = drop ? drop.pickupStart : bakeDayKitchen ? bakeDay!.pickupStart : mode === 'later' ? chosen : null;
    const pickupBy = drop ? drop.pickupEnd : bakeDayKitchen ? bakeDay!.pickupEnd : undefined;
    const cookDay = scheduledFor ? new Date(scheduledFor) : placedAt;
    const short = totals.lines.find((line) => {
      const item = restaurant.menu.find((m) => m.id === line.itemId);
      const left = item ? remainingToday(item, state.orders, restaurant.id, cookDay) : null;
      return left !== null && line.quantity > left;
    });
    if (short) {
      notify(
        'Almost gone',
        `${restaurant.name} doesn’t have enough ${short.name} left for that day. Lower the quantity or pick another day.`,
      );
      return;
    }
    const createdAt = placedAt.toISOString();
    if (supabase) {
      // Backend on: the server checks the kitchen, prices, limits, code and drop, and returns the order.
      setPlacing(true);
      try {
        const serverId = await placeRemoteOrder(supabase, {
          restaurantId: restaurant.id,
          lines: totals.lines.map((l) => ({ itemId: l.itemId, quantity: l.quantity })),
          customerNote: note,
          scheduledFor,
          tipCents: tip,
          ...(drop ? { dropId: drop.id } : {}),
          ...(codeResult?.ok && discount > 0 ? { discountCode: codeResult.code.code } : {}),
        });
        // Card payments on: the card sheet opens; backing out calls the order off and keeps the cart.
        if (!(await payForOrder(supabase, serverId))) return;
        await refreshFromServer();
        // First order: ask to send "accepted" and "ready for pickup" notifications.
        void registerForPush(supabase, { ask: true });
        dispatch({ type: 'clearCart' });
        router.push({ pathname: '/order/[id]', params: { id: serverId, celebrate: '1' } });
      } catch (e) {
        notify('Your order didn’t go through', e instanceof Error ? e.message : 'Check your connection and try again.');
      } finally {
        setPlacing(false);
      }
      return;
    }
    const orderId = newId('order');
    // Payments aren't connected yet: orders are recorded as placed without charging a card.
    dispatch({
      type: 'placeOrder',
      order: {
        id: orderId,
        customerId: user.id,
        customerName: user.name,
        restaurantId: restaurant.id,
        restaurantName: restaurant.name,
        lines: totals.lines,
        subtotalCents: totals.subtotalCents,
        movementFeeCents: feeCents,
        kitchenFeeCents: kitchenFee(foodCents, kitchenFeeRate(restaurant, placedAt)),
        ...(codeResult?.ok && discount > 0 ? { discountCode: codeResult.code.code, discountCents: discount } : {}),
        tipCents: tip,
        totalCents: grandTotal,
        pickupAddress: [restaurant.address, restaurant.city].filter(Boolean).join(', '),
        ...(restaurant.pickupInstructions?.trim() ? { pickupInstructions: restaurant.pickupInstructions.trim() } : {}),
        ...(restaurant.pickupPhotoUri ? { pickupPhotoUri: restaurant.pickupPhotoUri } : {}),
        status: 'placed',
        statusHistory: [{ status: 'placed', at: createdAt }],
        chefNote: '',
        customerNote: note.trim().slice(0, 280),
        createdAt,
        estimatedReadyAt: scheduledFor ?? estimateReadyAt(createdAt, restaurant.prepMinutes),
        scheduledFor,
        ...(pickupBy ? { pickupBy } : {}),
        ...(drop ? { dropId: drop.id, dropTitle: drop.title } : {}),
      },
    });
    router.push({ pathname: '/order/[id]', params: { id: orderId, celebrate: '1' } });
  };

  const buttonTitle = drop
    ? 'Order for the drop'
    : bakeDayKitchen && bakeDay
      ? `Order for ${midSentence(bakeDayDate(bakeDay, now))}`
      : mode === 'later'
        ? 'Schedule pickup'
        : 'Place order';
  const lead = totals.lines.map((l) => restaurant.menu.find((m) => m.id === l.itemId)?.photoUri).find(Boolean);

  return (
    <View style={{ flex: 1, backgroundColor: colors.bg }}>
      <ScrollView
        ref={scroll}
        keyboardShouldPersistTaps="handled"
        contentContainerStyle={[styles.content, { paddingTop: insets.top + spacing.md, paddingBottom: TAB_BAR_SPACE + 96 }]}>
        <Ambient uri={lead ?? restaurant.coverUris[0]} height={620} strength={0.5} />
        <View style={{ gap: 14 }}>
          <Heading size={36}>Your order</Heading>
          <Pressable
            accessibilityRole="link"
            accessibilityLabel={`From ${restaurant.name}. Open kitchen`}
            onPress={() => router.push({ pathname: '/restaurant/[id]', params: { id: restaurant.id } })}
            style={({ pressed }) => [styles.kitchen, pressed && { opacity: 0.7 }]}>
            <RestaurantCover restaurant={restaurant} style={styles.kitchenPhoto} monogramSize={20} size="thumb" />
            <Text style={styles.kitchenName} numberOfLines={1}>
              {restaurant.name}
            </Text>
            <Icon name="chevron-right" size={17} color={colors.textMuted} />
          </Pressable>
        </View>

        <View style={{ gap: 10 }}>
          {totals.lines.map((line) => {
            const item = restaurant.menu.find((m) => m.id === line.itemId);
            return (
              <SwipeToRemove
                key={line.itemId}
                label={line.name}
                onRemove={() => dispatch({ type: 'setCartQuantity', itemId: line.itemId, quantity: 0 })}>
                <View style={styles.line}>
                  {item?.photoUri ? (
                    <Photo uri={item.photoUri} size="thumb" style={styles.linePhoto} />
                  ) : (
                    <View style={[styles.linePhoto, styles.lineNoPhoto]}>
                      <Icon name="silverware-variant" size={22} color={colors.textMuted} />
                    </View>
                  )}
                  <View style={{ flex: 1, gap: 3 }}>
                    <Text style={styles.itemName} numberOfLines={3}>
                      {dishTitle(line.name)}
                    </Text>
                    <Text style={styles.each}>{formatCents(line.priceCents * line.quantity)}</Text>
                  </View>
                  <AddControl
                    name={line.name}
                    quantity={line.quantity}
                    size={38}
                    onAdd={() => dispatch({ type: 'setCartQuantity', itemId: line.itemId, quantity: line.quantity + 1 })}
                    onChange={(quantity) => dispatch({ type: 'setCartQuantity', itemId: line.itemId, quantity })}
                  />
                </View>
              </SwipeToRemove>
            );
          })}
          <Pressable
            accessibilityRole="button"
            onPress={() => router.push({ pathname: '/restaurant/[id]', params: { id: restaurant.id } })}
            hitSlop={6}
            style={({ pressed }) => [styles.addMore, pressed && { opacity: 0.7 }]}>
            <Icon name="plus" size={17} color={colors.gold} />
            <Text style={styles.addMoreText}>Add more from this kitchen</Text>
          </Pressable>
        </View>

        <CartAllergyWarning names={risky} />

        <View style={{ gap: 14 }}>
          <View style={{ gap: 4 }}>
            <Heading size={24}>Pickup</Heading>
            <Text style={styles.sub}>
              In {restaurant.neighborhood || restaurant.city || 'the neighborhood'}. {chefFirst} shares the exact address
              once your order is accepted.
            </Text>
          </View>
          {drop ? (
            <View style={styles.dayRow}>
              <DateBlock date={drop.pickupStart} now={now} />
              <View style={{ flex: 1, gap: 2 }}>
                <Text style={styles.dayTitle}>{clockRange(drop.pickupStart, drop.pickupEnd)}</Text>
                <Text style={styles.sub}>
                  {drop.title}. {formatDropDeadline(drop, now)}
                </Text>
                <Countdown to={drop.closesAt} prefix="Closes in " />
              </View>
            </View>
          ) : bakeDayKitchen ? (
            bakeDays.length ? (
              <>
                <ScrollView
                  horizontal
                  showsHorizontalScrollIndicator={false}
                  contentContainerStyle={{ gap: 10, paddingHorizontal: gutter }}
                  style={{ marginHorizontal: -gutter }}
                  accessibilityRole="radiogroup">
                  {bakeDays.map((b) => {
                    const on = b.pickupStart === bakeDay?.pickupStart;
                    return (
                      <Pressable
                        key={b.pickupStart}
                        accessibilityRole="radio"
                        accessibilityState={{ checked: on }}
                        accessibilityLabel={`${formatBakeDay(b, now)}. ${formatCutoff(b, now)}`}
                        onPress={() => {
                          haptics.tap();
                          setBakeDayStart(b.pickupStart);
                        }}
                        style={({ pressed }) => pressed && { opacity: 0.8 }}>
                        <DateBlock date={b.pickupStart} now={now} size="lg" tone={on ? 'paper' : 'veil'} />
                      </Pressable>
                    );
                  })}
                </ScrollView>
                {bakeDay ? (
                  <View style={{ gap: 3 }}>
                    <Text style={styles.dayTitle}>
                      {bakeDayDate(bakeDay, now)}, any time {clockRange(bakeDay.pickupStart, bakeDay.pickupEnd)}
                    </Text>
                    <Text style={styles.sub}>
                      {formatCutoff(bakeDay, now)}. {chefFirst} bakes in one batch for the day.
                    </Text>
                  </View>
                ) : null}
              </>
            ) : (
              <Body muted>No bake days are taking orders right now.</Body>
            )
          ) : (
            <>
              <View style={styles.segment}>
                <WhenOption
                  title="When it’s ready"
                  detail={open ? `About ${restaurant.prepMinutes} min` : 'Closed right now'}
                  selected={mode === 'asap'}
                  disabled={!open}
                  onPress={() => setWhen('asap')}
                />
                <WhenOption
                  title="Pick a time"
                  detail={slots.length ? 'Today or tomorrow' : 'No times available'}
                  selected={mode === 'later'}
                  disabled={!slots.length}
                  onPress={() => setWhen('later')}
                />
              </View>
              {mode === 'later' && chosen ? (
                <PickerField
                  placeholder="Choose a time"
                  icon="clock-outline"
                  value={formatSlot(chosen, now)}
                  onPress={() => setSlotSheet(true)}
                  label="Pick up at"
                />
              ) : null}
            </>
          )}
        </View>

        <TextField
          label="Note for the chef (optional)"
          placeholder="Allergies, spice level, no onions…"
          icon="message-text-outline"
          value={note}
          onChangeText={setNote}
          maxLength={280}
        />

        <View style={{ gap: 14 }}>
          <View style={{ gap: 4 }}>
            <Heading size={24}>Add a tip</Heading>
            <Text style={styles.sub}>All of it goes to {chefAtEnd}.</Text>
          </View>
          <View style={styles.tips} accessibilityRole="radiogroup">
            {TIP_RATES.map((rate) => {
              const selected = rate === tipRate;
              return (
                <Pressable
                  key={rate}
                  accessibilityRole="radio"
                  accessibilityState={{ checked: selected }}
                  accessibilityLabel={rate ? `${rate * 100}% tip, ${formatCents(tipFor(totals.subtotalCents, rate))}` : 'No tip'}
                  onPress={() => {
                    haptics.tap();
                    setTipRate(rate);
                  }}
                  style={[styles.tip, selected && styles.tipOn]}>
                  <Text style={[styles.tipPct, selected && { color: colors.ink }]} maxFontSizeMultiplier={1.2}>
                    {rate ? `${rate * 100}%` : 'None'}
                  </Text>
                  {rate ? (
                    <Text style={[styles.tipAmt, selected && { color: colors.inkMuted }]} maxFontSizeMultiplier={1.2}>
                      {formatCents(tipFor(totals.subtotalCents, rate))}
                    </Text>
                  ) : null}
                </Pressable>
              );
            })}
          </View>
        </View>

        {hasCodes ? (
          codeResult?.ok ? (
            <View style={styles.codeApplied}>
              <Icon name="ticket-percent" size={20} color={colors.success} />
              <Text style={styles.codeAppliedText}>
                {codeResult.code.code} · {describeCode(codeResult.code)}
              </Text>
              <Pressable accessibilityRole="button" onPress={() => setApplied(null)} hitSlop={8}>
                <Text style={styles.codeRemove}>Remove</Text>
              </Pressable>
            </View>
          ) : codeOpen ? (
            <View style={{ gap: spacing.sm }}>
              <TextField
                label="Discount code"
                value={codeText}
                onChangeText={(t) => {
                  setCodeText(normalizeCode(t));
                  setCodeError(null);
                }}
                autoCapitalize="characters"
                autoCorrect={false}
                onSubmitEditing={tryCode}
                error={codeError}
              />
              <GoldButton title="Apply code" variant="outline" onPress={tryCode} />
              {applied && codeResult && !codeResult.ok ? <Text style={styles.codeErr}>{codeResult.error}</Text> : null}
            </View>
          ) : (
            <Pressable
              accessibilityRole="button"
              onPress={() => setCodeOpen(true)}
              hitSlop={6}
              style={({ pressed }) => [styles.addMore, pressed && { opacity: 0.7 }]}>
              <Icon name="ticket-percent" size={18} color={colors.gold} />
              <Text style={styles.addMoreText}>Have a discount code?</Text>
            </Pressable>
          )
        ) : null}

        <Ticket
          charges={[
            { label: 'Food', cents: totals.subtotalCents },
            ...(discount ? [{ label: `Code ${codeResult?.ok ? codeResult.code.code : ''}`, cents: -discount }] : []),
            { label: 'Movement fee', cents: feeCents },
            ...(tip ? [{ label: `Tip for ${chefFirst}`, cents: tip }] : []),
          ]}
          totalCents={grandTotal}
          footer={
            <Text style={styles.movement}>
              The movement fee keeps Manna running: {MOVEMENT_FEE_TERMS}. No delivery fee, and no markup on the menu prices.
            </Text>
          }
        />

        <Text style={styles.note}>{CHECKOUT_PAYMENT_NOTE}</Text>
        <Pressable
          accessibilityRole="button"
          onPress={() => dispatch({ type: 'clearCart' })}
          style={{ alignSelf: 'center' }}
          hitSlop={10}>
          <Text style={styles.clear}>Clear cart</Text>
        </Pressable>
      </ScrollView>
      {/* The order button stays in reach while they pick a day, add a tip or a code. */}
      <View pointerEvents="box-none" style={styles.orderBar}>
        <LinearGradient
          pointerEvents="none"
          colors={['rgba(10,9,8,0)', colors.bg]}
          locations={[0, 0.55]}
          style={StyleSheet.absoluteFill}
        />
        <GoldButton title={`${buttonTitle} · ${formatCents(grandTotal)}`} loading={placing} onPress={() => void placeOrder()} />
      </View>
      <OptionSheet
        visible={slotSheet}
        title="Pick up at"
        options={slots.map((value) => ({ value, label: formatSlot(value, now) }))}
        selected={chosen ? [chosen] : []}
        onSelect={([value]) => {
          setSlot(value ?? null);
          setWhen('later');
        }}
        onClose={() => setSlotSheet(false)}
      />
    </View>
  );
}

function WhenOption({
  title,
  detail,
  selected,
  disabled,
  onPress,
}: {
  title: string;
  detail: string;
  selected: boolean;
  disabled: boolean;
  onPress: () => void;
}) {
  return (
    <Pressable
      accessibilityRole="radio"
      accessibilityState={{ checked: selected, disabled }}
      disabled={disabled}
      onPress={() => {
        haptics.tap();
        onPress();
      }}
      style={[styles.when, selected && styles.whenOn, disabled && { opacity: 0.45 }]}>
      <Text style={[styles.whenTitle, selected && { color: colors.ink }]}>{title}</Text>
      <Text style={[styles.whenDetail, selected && { color: colors.inkMuted }]}>{detail}</Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  content: { paddingHorizontal: gutter, gap: 32 },
  empty: { alignItems: 'center', justifyContent: 'center', padding: spacing.lg },
  kitchen: { flexDirection: 'row', alignItems: 'center', gap: 10, alignSelf: 'flex-start', maxWidth: '100%' },
  kitchenPhoto: { width: 34, height: 34, borderRadius: 11, overflow: 'hidden' },
  kitchenName: { fontFamily: fonts.semibold, fontSize: 17, letterSpacing: -0.3, color: colors.ivory, flexShrink: 1 },
  line: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 14,
    padding: 10,
    paddingRight: 14,
    borderRadius: radius.lg,
    // Solid, so the red Remove button behind it doesn't show through.
    backgroundColor: '#25201B',
  },
  linePhoto: { width: 72, height: 72, borderRadius: 17 },
  lineNoPhoto: { backgroundColor: colors.veil, alignItems: 'center', justifyContent: 'center' },
  itemName: { fontFamily: fonts.semibold, fontSize: 16, lineHeight: 20, letterSpacing: -0.3, color: colors.ivory },
  each: { fontFamily: fonts.medium, fontSize: 15, color: colors.textMuted, fontVariant: ['tabular-nums'] },
  addMore: { flexDirection: 'row', alignItems: 'center', gap: 8, alignSelf: 'flex-start', paddingVertical: 6, paddingHorizontal: 4 },
  addMoreText: { fontFamily: fonts.semibold, fontSize: 15, color: colors.gold },
  sub: { fontFamily: fonts.body, fontSize: 15, lineHeight: 21, color: colors.textMuted },
  dayRow: { flexDirection: 'row', alignItems: 'center', gap: spacing.md },
  dayTitle: { fontFamily: fonts.semibold, fontSize: 17, letterSpacing: -0.3, color: colors.ivory },
  segment: { flexDirection: 'row', gap: 10 },
  when: { flex: 1, gap: 3, padding: spacing.md, borderRadius: radius.md, backgroundColor: colors.veil },
  whenOn: { backgroundColor: colors.paper },
  whenTitle: { fontFamily: fonts.semibold, fontSize: 15, letterSpacing: -0.2, color: colors.ivory },
  whenDetail: { fontFamily: fonts.medium, fontSize: 13, color: colors.textMuted },
  tips: { flexDirection: 'row', padding: 4, borderRadius: 24, backgroundColor: colors.veil },
  tip: { flex: 1, height: 58, alignItems: 'center', justifyContent: 'center', gap: 1, borderRadius: 20 },
  tipOn: { backgroundColor: colors.paper },
  tipPct: { fontFamily: fonts.semibold, fontSize: 16, letterSpacing: -0.2, color: colors.ivory },
  tipAmt: { fontFamily: fonts.medium, fontSize: 12, color: colors.textMuted, fontVariant: ['tabular-nums'] },
  codeErr: { fontFamily: fonts.medium, fontSize: 14, color: colors.danger },
  codeApplied: { flexDirection: 'row', alignItems: 'center', gap: 10, padding: spacing.md, borderRadius: radius.md, backgroundColor: colors.veil },
  codeAppliedText: { flex: 1, fontFamily: fonts.semibold, fontSize: 15, color: colors.ivory },
  codeRemove: { fontFamily: fonts.semibold, fontSize: 14, color: colors.textMuted },
  movement: { fontFamily: fonts.medium, fontSize: 13, lineHeight: 19, color: colors.inkMuted },
  note: { fontFamily: fonts.body, fontSize: 13, lineHeight: 19, color: colors.textFaint, textAlign: 'center', marginTop: -spacing.sm },
  clear: { fontFamily: fonts.semibold, color: colors.textMuted, fontSize: 15 },
  // Fades the list out behind the button and the floating tab bar.
  orderBar: {
    position: 'absolute',
    left: 0,
    right: 0,
    bottom: 0,
    paddingHorizontal: spacing.md,
    paddingTop: spacing.xl,
    paddingBottom: TAB_BAR_SPACE - 14,
  },
});
