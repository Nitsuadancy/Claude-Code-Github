import { router, useLocalSearchParams } from 'expo-router';
import * as Sharing from 'expo-sharing';
import { type ComponentRef, useCallback, useEffect, useRef, useState } from 'react';
import { Linking, Platform, Pressable, StyleSheet, Text, View } from 'react-native';
import { captureRef } from 'react-native-view-shot';

import { DateBlock } from '@/components/date-block';
import { Icon } from '@/components/icon';
import { KitchenUpdates } from '@/components/kitchen-updates';
import { Glass, Paper } from '@/components/material';
import { Breathe } from '@/components/motion';
import { OrderCelebration } from '@/components/order-celebration';
import { OrderHelpSheet } from '@/components/order-help-sheet';
import { Page } from '@/components/page';
import { PassportStamp } from '@/components/passport';
import { PickupSpot } from '@/components/pickup-spot';
import { RateOrderSheet, Stars } from '@/components/reviews';
import { Ticket } from '@/components/ticket';
import { GoldButton, Heading, IconCircleButton, type IconName } from '@/components/ui';
import { confirmAction, notify } from '@/lib/alert';
import { addPickupToCalendar } from '@/lib/calendar';
import * as haptics from '@/lib/haptics';
import {
  canCustomerCancel,
  canSayArrived,
  endedWithoutSale,
  formatClock,
  formatOrderTime,
  isActive,
  isAddressShared,
  orderNumber,
  ORDER_HEADLINE,
  ORDER_PROGRESS,
  ORDER_STATUS_LABEL,
  PICKUP_WITHIN_HOURS,
  pickupStatusLine,
} from '@/lib/orders';
import { chatState } from '@/lib/order-chat';
import { orderUpdates } from '@/lib/order-updates';
import { newStampNumber, ordinal } from '@/lib/passport';
import { directionsUrl, helpTopicsFor, pickupEvent } from '@/lib/order-extras';
import { publicName } from '@/lib/reviews';
import { formatPickup } from '@/lib/schedule';
import { newId } from '@/lib/validation';
import { useRestaurant, useStore, useUnreadMessages } from '@/state/store';
import { colors, fonts, radius, spacing } from '@/theme';
import type { Order, OrderStatus } from '@/types';

/** Live tracking for one order, with a celebration when it was just placed. */
export default function OrderTracking() {
  const { id, celebrate } = useLocalSearchParams<{ id: string; celebrate?: string }>();
  const { state, dispatch } = useStore();
  const order = state.orders.find((o) => o.id === id);
  const restaurant = useRestaurant(order?.restaurantId);
  const [celebrating, setCelebrating] = useState(celebrate === '1');
  const [rating, setRating] = useState(false);
  const [helping, setHelping] = useState(false);
  const [savingReceipt, setSavingReceipt] = useState(false);
  const receipt = useRef<ComponentRef<typeof View>>(null);
  const unread = useUnreadMessages(id);
  const myReview = state.reviews.find((r) => r.orderId === id);
  const endCelebration = useCallback(() => setCelebrating(false), []);

  useEffect(() => {
    if (celebrate === '1') haptics.success();
  }, [celebrate]);

  if (!order) {
    return (
      <Page title="Order not found" intro="It may have been removed, or it belongs to another account.">
        <GoldButton title="See your orders" variant="outline" onPress={() => router.replace('/foodie/orders')} />
      </Page>
    );
  }

  const chefName = restaurant?.chefName ?? order.restaurantName;
  const declined = endedWithoutSale(order.status);
  const mine = order.customerId === state.user?.id;
  const addressShared = isAddressShared(order.status) && order.pickupAddress.trim().length > 0;
  const helpTopics = helpTopicsFor(order.status);
  const helpLabel = helpTopics.find((t) => t.kind === order.issue?.kind)?.label;
  const stampNumber = newStampNumber(order, state.orders);
  const chat = chatState(order, new Date());
  const hasMessages = state.messages.some((m) => m.orderId === order.id);
  const openChat = () => router.push({ pathname: '/chat/[orderId]', params: { orderId: order.id } });

  const saveReceipt = async () => {
    setSavingReceipt(true);
    try {
      // view-shot's types predate React Native's new element type.
      const uri = await captureRef(receipt as Parameters<typeof captureRef>[0], { format: 'png', quality: 1 });
      if (!(await Sharing.isAvailableAsync())) throw new Error('Sharing unavailable');
      haptics.success();
      await Sharing.shareAsync(uri, { mimeType: 'image/png', dialogTitle: `Receipt No. ${orderNumber(order.id)}`, UTI: 'public.png' });
    } catch {
      notify('Open Manna on your phone', 'Saving a receipt image works in the Manna app on your phone.');
    } finally {
      setSavingReceipt(false);
    }
  };

  const active = isActive(order.status);
  const now = new Date();
  const dish = order.lines
    .map((l) => restaurant?.menu.find((m) => m.id === l.itemId || m.name === l.name)?.photoUri)
    .find(Boolean);
  const here = mine && canSayArrived(order, now);

  return (
    <View style={{ flex: 1 }}>
      <Page
        title={ORDER_HEADLINE[order.status]}
        ambient={dish ?? restaurant?.coverUris[0]}
        contentStyle={{ gap: 26 }}
        onBack={() => (router.canGoBack() ? router.back() : router.replace('/foodie/orders'))}
        right={mine && !order.issue ? <IconCircleButton icon="lifebuoy" label="Get help with this order" onPress={() => setHelping(true)} /> : null}
        footer={
          here ? (
            <GoldButton
              title="I’m here"
              icon="map-marker-outline"
              onPress={() => {
                haptics.success();
                dispatch({ type: 'markArrived', orderId: order.id, customerId: order.customerId });
              }}
            />
          ) : undefined
        }
        header={
          <View style={{ gap: 22 }}>
            <View style={{ gap: 8 }}>
              <Pressable
                accessibilityRole="link"
                disabled={!restaurant}
                onPress={() => router.push({ pathname: '/restaurant/[id]', params: { id: order.restaurantId } })}
                hitSlop={8}
                style={styles.kitchenRow}>
                <Text style={styles.kitchen} numberOfLines={1}>
                  {order.restaurantName}
                </Text>
                {restaurant ? <Icon name="chevron-right" size={16} color={colors.textMuted} /> : null}
              </Pressable>
              <Heading size={40} style={{ letterSpacing: -1.6 }}>
                {ORDER_HEADLINE[order.status]}
              </Heading>
              {active ? (
                <Text style={styles.eta}>
                  {order.scheduledFor ? formatPickup(order.scheduledFor, order.pickupBy, now) : pickupStatusLine(order)}
                </Text>
              ) : null}
            </View>
            {declined ? null : <Steps order={order} />}
          </View>
        }>
        {declined ? (
          <Text style={styles.declined}>
            {order.status === 'cancelled'
              ? 'You cancelled before the kitchen started, so you won’t be charged.'
              : 'The kitchen couldn’t take this order, so you won’t be charged. Try another dish or another kitchen.'}
          </Text>
        ) : null}

        {order.arrivedAt && active ? (
          <View style={styles.callout}>
            <Icon name="map-marker" size={20} color={colors.gold} />
            <Text style={styles.calloutText}>{chefName} knows you’re here. Hang tight.</Text>
          </View>
        ) : null}

        {mine && stampNumber && restaurant ? (
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={`New passport stamp: ${order.restaurantName} is the ${ordinal(stampNumber)} kitchen in your passport. Open your passport`}
            onPress={() => router.navigate('/foodie/profile')}
            style={({ pressed }) => [styles.callout, pressed && { opacity: 0.85 }]}>
            <PassportStamp restaurant={restaurant} size={62} />
            <View style={{ flex: 1, gap: 2 }}>
              <Text style={styles.stampEyebrow}>New stamp</Text>
              <Text style={styles.calloutText}>
                {stampNumber === 1
                  ? `${order.restaurantName} is the first kitchen in your passport.`
                  : `${order.restaurantName} is the ${ordinal(stampNumber)} kitchen in your passport.`}
              </Text>
            </View>
            <Icon name="chevron-right" size={18} color={colors.textMuted} />
          </Pressable>
        ) : null}

        {order.status === 'completed' && !myReview && mine ? (
          <Pressable
            accessibilityRole="button"
            onPress={() => setRating(true)}
            style={({ pressed }) => [styles.rateCard, pressed && { opacity: 0.85 }]}>
            <Text style={styles.rateTitle}>How was {chefName}’s food?</Text>
            <View style={styles.rateStars} accessibilityElementsHidden importantForAccessibility="no-hide-descendants">
              {[1, 2, 3, 4, 5].map((n) => (
                <Icon key={n} name="star-outline" size={34} color={colors.gold} />
              ))}
            </View>
          </Pressable>
        ) : null}
        {myReview ? (
          <View style={styles.thanks}>
            <Stars value={myReview.stars} size={18} />
            <Text style={styles.thanksText}>Thanks for your review. It helps {chefName} grow.</Text>
          </View>
        ) : null}

        <KitchenUpdates updates={orderUpdates(order)} chefName={chefName} chefPhotoUri={restaurant?.chefPhotoUri} />

        {active ? (
          <Paper
            sections={[
              <View key="number" style={styles.stub}>
                <View style={{ flex: 1, gap: 1 }}>
                  <Text style={styles.stubLabel}>Say this at pickup</Text>
                  <Text style={styles.number} accessibilityLabel={`Order number ${orderNumber(order.id)}`}>
                    {orderNumber(order.id)}
                  </Text>
                </View>
                {order.scheduledFor ? <DateBlock date={order.scheduledFor} now={now} tone="ink" size="lg" /> : null}
              </View>,
              <View key="place" style={{ gap: 6 }}>
                <Text style={styles.address}>
                  {addressShared
                    ? order.pickupAddress
                    : `Pickup in ${restaurant?.neighborhood || 'the neighborhood'}`}
                </Text>
                <Text style={styles.stubBody}>
                  {addressShared
                    ? order.pickupInstructions || `${chefName} will meet you there.`
                    : `The exact address appears here once ${chefName} accepts.`}
                </Text>
                <Text style={styles.stubFine}>
                  {order.pickupBy
                    ? `Pick up by ${formatClock(order.pickupBy)}.`
                    : `Pick up within ${PICKUP_WITHIN_HOURS} hours of your order being ready.`}{' '}
                  Food that isn’t picked up is still paid to {chefName}, since it was made for you.
                </Text>
              </View>,
            ]}
          />
        ) : null}

        {active && addressShared && order.pickupPhotoUri ? (
          <PickupSpot photoUri={order.pickupPhotoUri} address={order.pickupAddress} />
        ) : null}

        {mine && active ? (
          <View style={styles.actions}>
            {addressShared ? (
              <OrderAction
                icon="navigation"
                label="Directions"
                onPress={() => void Linking.openURL(directionsUrl(order.pickupAddress, Platform.OS))}
              />
            ) : null}
            {chat === 'open' || hasMessages ? (
              <OrderAction
                icon="message-text-outline"
                label="Message"
                hint={chat === 'open' ? `Message ${chefName}` : 'View messages'}
                badge={unread}
                onPress={openChat}
              />
            ) : null}
            <OrderAction
              icon="calendar-plus"
              label="Calendar"
              hint="Add pickup to your calendar"
              onPress={() => void addPickupToCalendar(pickupEvent(order, restaurant?.neighborhood))}
            />
            <OrderAction icon="image-down" label="Receipt" hint="Save receipt" busy={savingReceipt} onPress={saveReceipt} />
          </View>
        ) : null}

        <View ref={receipt} collapsable={false}>
          <Ticket
            heading={`No. ${orderNumber(order.id)} · ${formatOrderTime(order.createdAt)}`}
            items={order.lines.map((l) => ({ label: `${l.quantity} × ${l.name}`, cents: l.priceCents * l.quantity }))}
            charges={[
              { label: 'Food', cents: order.subtotalCents },
              ...(order.discountCents ? [{ label: `Code ${order.discountCode ?? ''}`.trim(), cents: -order.discountCents }] : []),
              { label: 'Movement fee', cents: order.movementFeeCents },
              ...(order.deliveryFeeCents ? [{ label: 'Delivery', cents: order.deliveryFeeCents }] : []),
              ...(order.tipCents ? [{ label: `Tip for ${chefName}`, cents: order.tipCents }] : []),
            ]}
            totalCents={order.totalCents}
          />
        </View>

        {mine && order.issue ? (
          <View style={styles.callout}>
            <Icon name="lifebuoy" size={20} color={colors.gold} />
            <Text style={styles.calloutText}>
              We have your message{helpLabel ? ` about “${helpLabel.toLowerCase()}”` : ''}, sent{' '}
              {formatOrderTime(order.issue.at)}. Manna’s team replies within 24 hours.
            </Text>
          </View>
        ) : null}

        <View style={{ gap: 10 }}>
          {mine && order.status === 'completed' ? (
            <GoldButton title="Save receipt" icon="image-down" variant="outline" loading={savingReceipt} onPress={() => void saveReceipt()} />
          ) : null}
          {mine && !active && (chat === 'open' || hasMessages) ? (
            <GoldButton
              title={chat === 'open' ? `Message ${chefName}` : 'View messages'}
              icon="message-text-outline"
              variant="outline"
              onPress={openChat}
            />
          ) : null}
          {restaurant && !active ? (
            <GoldButton
              title={`Visit ${order.restaurantName}`}
              variant="outline"
              onPress={() => router.push({ pathname: '/restaurant/[id]', params: { id: restaurant.id } })}
            />
          ) : null}
          {mine && !order.issue ? (
            <GoldButton title="Need help with this order?" variant="ghost" onPress={() => setHelping(true)} />
          ) : null}
          {canCustomerCancel(order.status) && mine ? (
            <GoldButton
              title="Cancel order"
              variant="ghost"
              onPress={() =>
                confirmAction(
                  'Cancel this order?',
                  `${chefName} hasn’t started on it yet, so you won’t be charged.`,
                  'Cancel order',
                  () => dispatch({ type: 'cancelOrder', orderId: order.id, customerId: order.customerId }),
                  'Keep it',
                )
              }
            />
          ) : null}
        </View>
      </Page>

      <OrderHelpSheet
        visible={helping}
        topics={helpTopics}
        onMessageKitchen={
          chat === 'open'
            ? () => {
                setHelping(false);
                openChat();
              }
            : undefined
        }
        kitchenName={chefName}
        onClose={() => setHelping(false)}
        onSend={(kind, note) => {
          haptics.success();
          dispatch({ type: 'reportOrderIssue', orderId: order.id, customerId: order.customerId, kind, note });
          setHelping(false);
        }}
      />

      <RateOrderSheet
        visible={rating}
        restaurantName={order.restaurantName}
        chefName={chefName}
        onClose={() => setRating(false)}
        onSubmit={(stars, tags, text) => {
          if (!state.user) return;
          dispatch({
            type: 'addReview',
            review: {
              id: newId('review'),
              orderId: order.id,
              restaurantId: order.restaurantId,
              customerId: state.user.id,
              customerName: publicName(state.user.name),
              stars,
              tags,
              text,
              createdAt: new Date().toISOString(),
            },
          });
          setRating(false);
        }}
      />

      {celebrating ? (
        <OrderCelebration
          chefName={chefName}
          number={orderNumber(order.id)}
          photoUri={dish ?? restaurant?.coverUris[0]}
          pickupDate={order.scheduledFor ?? undefined}
          now={now}
          onDone={endCelebration}
        />
      ) : null}
    </View>
  );
}

/** Five thick segments, the current one breathing, with when each step happened underneath. */
function Steps({ order }: { order: Order }) {
  const current = ORDER_PROGRESS.indexOf(order.status);
  const active = isActive(order.status);
  const reached = ORDER_PROGRESS.slice(0, current + 1)
    .map((status) => ({ status, at: order.statusHistory.find((h) => h.status === status)?.at }))
    .filter((h): h is { status: OrderStatus; at: string } => !!h.at);
  return (
    <View style={{ gap: 14 }}>
      <View
        style={styles.segments}
        accessible
        accessibilityLabel={`Step ${current + 1} of ${ORDER_PROGRESS.length}: ${ORDER_STATUS_LABEL[order.status]}`}>
        {ORDER_PROGRESS.map((status, i) =>
          i === current && active ? (
            <Breathe key={status} style={[styles.segment, styles.segmentOn]} />
          ) : (
            <View key={status} style={[styles.segment, i <= current && styles.segmentOn]} />
          ),
        )}
      </View>
      <View style={styles.log}>
        {reached.map((h) => (
          <Text key={h.status} style={styles.logItem}>
            <Text style={styles.logTime}>{formatClock(h.at)}</Text>
            {'  '}
            {STEP_LABEL[h.status]}
          </Text>
        ))}
      </View>
    </View>
  );
}

const STEP_LABEL: Record<OrderStatus, string> = { ...ORDER_STATUS_LABEL, placed: 'Order sent', preparing: 'Cooking started' };

/** Round glass buttons under the pickup ticket: directions, message, calendar, receipt. */
function OrderAction({
  icon,
  label,
  hint,
  onPress,
  busy,
  badge,
}: {
  icon: IconName;
  label: string;
  /** What the button does, in full, for screen readers. */
  hint?: string;
  onPress: () => void;
  busy?: boolean;
  badge?: number;
}) {
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={badge ? `${hint ?? label}, ${badge} new` : (hint ?? label)}
      accessibilityState={{ busy: !!busy }}
      disabled={busy}
      onPress={onPress}
      style={({ pressed }) => [styles.action, (pressed || busy) && { opacity: 0.6 }]}>
      <Glass style={styles.actionCircle} round={29}>
        <Icon name={icon} size={23} color={colors.ivory} />
      </Glass>
      {badge ? (
        <View style={styles.actionBadge}>
          <Text style={styles.actionBadgeText}>{badge > 9 ? '9+' : badge}</Text>
        </View>
      ) : null}
      <Text style={styles.actionText} numberOfLines={1} maxFontSizeMultiplier={1.2}>
        {label}
      </Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  kitchenRow: { flexDirection: 'row', alignItems: 'center', gap: 4, alignSelf: 'flex-start', maxWidth: '100%' },
  kitchen: { fontFamily: fonts.semibold, fontSize: 16, color: 'rgba(247,244,238,0.8)', flexShrink: 1 },
  eta: { fontFamily: fonts.semibold, fontSize: 19, lineHeight: 25, letterSpacing: -0.4, color: colors.goldBright, fontVariant: ['tabular-nums'] },
  segments: { flexDirection: 'row', gap: 5 },
  segment: { flex: 1, height: 7, borderRadius: 4, backgroundColor: 'rgba(247,244,238,0.18)' },
  segmentOn: { backgroundColor: colors.goldBright },
  log: { flexDirection: 'row', flexWrap: 'wrap', columnGap: 18, rowGap: 5 },
  logItem: { fontFamily: fonts.medium, fontSize: 14, color: colors.textMuted },
  logTime: { fontFamily: fonts.semibold, color: colors.text, fontVariant: ['tabular-nums'] },
  declined: { fontFamily: fonts.medium, fontSize: 17, lineHeight: 25, color: colors.text, marginTop: -8 },
  callout: { flexDirection: 'row', alignItems: 'center', gap: 14, padding: spacing.md, borderRadius: radius.lg, backgroundColor: colors.veil },
  calloutText: { flex: 1, fontFamily: fonts.medium, fontSize: 15, lineHeight: 21, color: colors.ivory },
  stampEyebrow: { fontFamily: fonts.semibold, fontSize: 14, color: colors.gold },
  rateCard: { alignItems: 'center', gap: 14, paddingVertical: 24, paddingHorizontal: spacing.md, borderRadius: radius.lg, backgroundColor: colors.veil },
  rateTitle: { fontFamily: fonts.display, fontSize: 22, letterSpacing: -0.6, color: colors.ivory, textAlign: 'center' },
  rateStars: { flexDirection: 'row', gap: 8 },
  thanks: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  thanksText: { flex: 1, fontFamily: fonts.medium, fontSize: 14, lineHeight: 20, color: colors.textMuted },
  stub: { flexDirection: 'row', alignItems: 'center', gap: spacing.md },
  stubLabel: { fontFamily: fonts.semibold, fontSize: 14, color: colors.inkGold },
  number: { fontFamily: fonts.display, fontSize: 60, lineHeight: 64, letterSpacing: -2.4, color: colors.ink, fontVariant: ['tabular-nums'] },
  address: { fontFamily: fonts.display, fontSize: 20, lineHeight: 25, letterSpacing: -0.5, color: colors.ink },
  stubBody: { fontFamily: fonts.medium, fontSize: 15, lineHeight: 21, color: colors.ink },
  stubFine: { fontFamily: fonts.medium, fontSize: 13, lineHeight: 18, color: colors.inkMuted },
  actions: { flexDirection: 'row', justifyContent: 'space-evenly' },
  action: { alignItems: 'center', gap: 8, minWidth: 72 },
  actionCircle: { width: 58, height: 58, alignItems: 'center', justifyContent: 'center', overflow: 'hidden' },
  actionText: { fontFamily: fonts.medium, fontSize: 13, color: colors.text },
  actionBadge: {
    position: 'absolute',
    top: -2,
    right: 6,
    minWidth: 21,
    height: 21,
    borderRadius: 11,
    paddingHorizontal: 5,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: colors.gold,
  },
  actionBadgeText: { fontFamily: fonts.bold, fontSize: 12, color: colors.onGold },
});
