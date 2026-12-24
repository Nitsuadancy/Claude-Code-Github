import { LinearGradient } from 'expo-linear-gradient';
import { router, useScrollToTop } from 'expo-router';
import { useRef } from 'react';
import { FlatList, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { EmptyState } from '@/components/empty-state';
import { Icon } from '@/components/icon';
import { Group, ListRow } from '@/components/list';
import { Ambient } from '@/components/material';
import { UnreadMessagesLine } from '@/components/unread-line';
import { PressableScale } from '@/components/motion';
import { OrderProgress } from '@/components/order-progress';
import { Photo } from '@/components/photo';
import { usePullToRefresh } from '@/components/pull-to-refresh';
import { RestaurantCover } from '@/components/restaurant-card';
import { TAB_BAR_SPACE } from '@/components/tab-bar';
import { Heading } from '@/components/ui';
import { REQUEST_STATUS_LABEL } from '@/lib/custom-orders';
import { formatCents } from '@/lib/money';
import { endedWithoutSale, formatMonthDay, isActive, ORDER_HEADLINE, ORDER_STATUS_LABEL, pickupStatusLine } from '@/lib/orders';
import { formatPickup } from '@/lib/schedule';
import { temptingPhotos } from '@/lib/taste';
import { useAllRestaurants, useStore } from '@/state/store';
import { colors, fonts, gutter, radius, spacing } from '@/theme';
import type { Order, Restaurant } from '@/types';

/** The photo that stands for an order: a dish in it, when the kitchen still has a photo of one. */
function orderPhoto(order: Order, restaurant?: Restaurant): string | undefined {
  return order.lines.map((l) => restaurant?.menu.find((m) => m.id === l.itemId || m.name === l.name)?.photoUri).find(Boolean);
}

export default function Orders() {
  const { state } = useStore();
  const restaurants = useAllRestaurants();
  const insets = useSafeAreaInsets();
  const list = useRef<FlatList<Order>>(null);
  useScrollToTop(list);
  const refreshControl = usePullToRefresh();
  const orders = state.orders.filter((o) => o.customerId === state.user?.id);
  const live = orders.filter((o) => isActive(o.status));
  const past = orders.filter((o) => !isActive(o.status));
  const kitchen = (o: Order) => restaurants.find((r) => r.id === o.restaurantId);
  const reviewed = new Set(state.reviews.map((r) => r.orderId));
  // Custom requests still being worked out; accepted ones show up as orders.
  const requests = state.customRequests
    .filter((r) => r.customerId === state.user?.id && (r.status === 'open' || r.status === 'quoted'))
    .sort((a, b) => b.createdAt.localeCompare(a.createdAt));
  const lit = live[0] ? (orderPhoto(live[0], kitchen(live[0])) ?? kitchen(live[0])?.coverUris[0]) : undefined;
  const open = (id: string) => router.push({ pathname: '/order/[id]', params: { id } });

  return (
    <View style={{ flex: 1, backgroundColor: colors.bg }}>
      <Ambient uri={lit} strength={0.5} />
      <FlatList
        ref={list}
        refreshControl={refreshControl}
        data={past}
        keyExtractor={(o) => o.id}
        contentContainerStyle={{
          paddingTop: insets.top + spacing.md,
          paddingHorizontal: gutter,
          paddingBottom: TAB_BAR_SPACE + spacing.lg,
        }}
        ListHeaderComponent={
          <View style={styles.header}>
            <Heading size={36}>Orders</Heading>
            {live.map((o) => (
              <LiveOrder key={o.id} order={o} restaurant={kitchen(o)} onPress={() => open(o.id)} />
            ))}
            {requests.length ? (
              <Group title="Custom requests">
                {requests.map((r) => (
                  <ListRow
                    key={r.id}
                    icon="cake"
                    tone={r.status === 'quoted' ? 'gold' : 'plain'}
                    label={`${r.occasion} · ${r.restaurantName}`}
                    detail={
                      r.status === 'quoted' && r.quote
                        ? `Price ready: ${formatCents(r.quote.priceCents)}. Tap to order`
                        : REQUEST_STATUS_LABEL[r.status]
                    }
                    onPress={() => router.push({ pathname: '/custom/[id]', params: { id: r.id } })}
                  />
                ))}
              </Group>
            ) : null}
            {past.length && (live.length || requests.length) ? <Heading size={24}>Past orders</Heading> : null}
          </View>
        }
        ItemSeparatorComponent={() => <View style={styles.divider} />}
        renderItem={({ item }) => (
          <PastOrder
            order={item}
            restaurant={kitchen(item)}
            toRate={item.status === 'completed' && !reviewed.has(item.id)}
            onPress={() => open(item.id)}
          />
        )}
        ListEmptyComponent={
          live.length || requests.length ? undefined : (
            <EmptyState
              art="ticket"
              photos={temptingPhotos(restaurants)}
              title={state.user ? 'No orders yet' : 'Your orders live here'}
              body={
                state.user
                  ? 'When you place an order, you can follow it here from the oven to pickup.'
                  : 'Find something you love and order it. You’ll sign in with your phone number at checkout, and can follow it here from the oven to pickup.'
              }
              action={{ title: 'Find something delicious', onPress: () => router.navigate('/foodie') }}
            />
          )
        }
      />
    </View>
  );
}

/** An order on its way: the food, large, with where it's at across the bottom. */
function LiveOrder({ order, restaurant, onPress }: { order: Order; restaurant?: Restaurant; onPress: () => void }) {
  const photo = orderPhoto(order, restaurant);
  const when = order.scheduledFor ? formatPickup(order.scheduledFor, order.pickupBy, new Date()) : pickupStatusLine(order);
  return (
    <PressableScale
      accessibilityRole="button"
      accessibilityLabel={`${order.restaurantName}: ${ORDER_HEADLINE[order.status]}. ${when}`}
      accessibilityHint="Opens live tracking"
      onPress={onPress}
      scaleTo={0.98}
      style={styles.live}>
      {photo ? (
        <Photo uri={photo} size="full" style={StyleSheet.absoluteFill} />
      ) : restaurant ? (
        <RestaurantCover restaurant={restaurant} style={StyleSheet.absoluteFill} monogramSize={80} size="full" />
      ) : null}
      <LinearGradient
        colors={['rgba(10,9,8,0.12)', 'rgba(10,9,8,0.2)', 'rgba(10,9,8,0.92)']}
        locations={[0, 0.35, 0.95]}
        style={StyleSheet.absoluteFill}
      />
      <View style={styles.liveText}>
        <Text style={styles.liveKitchen} numberOfLines={1}>
          {order.restaurantName}
        </Text>
        <Text style={styles.liveTitle} maxFontSizeMultiplier={1.25}>
          {ORDER_HEADLINE[order.status]}
        </Text>
        <Text style={styles.liveWhen}>{when}</Text>
        <View style={{ marginTop: 10 }}>
          <OrderProgress order={order} />
        </View>
        <UnreadMessagesLine orderId={order.id} />
      </View>
    </PressableScale>
  );
}

function PastOrder({
  order,
  restaurant,
  toRate,
  onPress,
}: {
  order: Order;
  restaurant?: Restaurant;
  toRate: boolean;
  onPress: () => void;
}) {
  const photo = orderPhoto(order, restaurant);
  const items = order.lines.map((l) => `${l.quantity} × ${l.name}`).join(', ');
  const ended = endedWithoutSale(order.status);
  return (
    <PressableScale
      accessibilityRole="button"
      accessibilityLabel={`${order.restaurantName}, ${ORDER_STATUS_LABEL[order.status]}. ${items}. ${formatCents(order.totalCents)}`}
      onPress={onPress}
      style={styles.past}>
      {photo ? (
        <Photo uri={photo} size="thumb" style={[styles.pastPhoto, ended && { opacity: 0.5 }]} />
      ) : restaurant ? (
        <RestaurantCover restaurant={restaurant} style={styles.pastPhoto} monogramSize={34} size="thumb" />
      ) : (
        <View style={[styles.pastPhoto, styles.pastNoPhoto]}>
          <Icon name="silverware-variant" size={24} color={colors.textMuted} />
        </View>
      )}
      <View style={{ flex: 1, gap: 3 }}>
        <View style={styles.pastTop}>
          <Text style={styles.pastKitchen} numberOfLines={1}>
            {order.restaurantName}
          </Text>
          <Text style={styles.pastTotal}>{formatCents(order.totalCents)}</Text>
        </View>
        <Text style={styles.pastItems} numberOfLines={1}>
          {items}
        </Text>
        <Text style={[styles.pastMeta, ended && { color: colors.danger }]}>
          {ORDER_STATUS_LABEL[order.status]} · {formatMonthDay(order.createdAt)}
        </Text>
        <UnreadMessagesLine orderId={order.id} />
        {toRate ? (
          <View style={styles.rate}>
            {[1, 2, 3, 4, 5].map((n) => (
              <Icon key={n} name="star-outline" size={16} color={colors.gold} />
            ))}
            <Text style={styles.rateText}>Rate your meal</Text>
          </View>
        ) : null}
      </View>
    </PressableScale>
  );
}

const styles = StyleSheet.create({
  header: { gap: 26, marginBottom: spacing.md },
  live: { height: 340, borderRadius: radius.xl, overflow: 'hidden', backgroundColor: colors.surface, justifyContent: 'flex-end' },
  liveText: { padding: 20, gap: 4 },
  liveKitchen: { fontFamily: fonts.semibold, fontSize: 15, color: 'rgba(247,244,238,0.82)' },
  liveTitle: { fontFamily: fonts.display, fontSize: 30, lineHeight: 33, letterSpacing: -1, color: colors.ivory },
  liveWhen: { fontFamily: fonts.semibold, fontSize: 16, letterSpacing: -0.2, color: colors.goldBright, fontVariant: ['tabular-nums'] },
  divider: { height: StyleSheet.hairlineWidth, backgroundColor: colors.border, marginLeft: 98 },
  past: { flexDirection: 'row', alignItems: 'center', gap: spacing.md, paddingVertical: 14 },
  pastPhoto: { width: 82, height: 82, borderRadius: 20, overflow: 'hidden' },
  pastNoPhoto: { backgroundColor: colors.veil, alignItems: 'center', justifyContent: 'center' },
  pastTop: { flexDirection: 'row', alignItems: 'baseline', gap: 12 },
  pastKitchen: { flex: 1, fontFamily: fonts.display, fontSize: 18, letterSpacing: -0.4, color: colors.ivory },
  pastTotal: { fontFamily: fonts.semibold, fontSize: 15, color: colors.text, fontVariant: ['tabular-nums'] },
  pastItems: { fontFamily: fonts.body, fontSize: 15, color: colors.textMuted },
  pastMeta: { fontFamily: fonts.medium, fontSize: 13, color: colors.textFaint },
  rate: { flexDirection: 'row', alignItems: 'center', gap: 2, marginTop: 3 },
  rateText: { fontFamily: fonts.semibold, fontSize: 14, color: colors.gold, marginLeft: 6 },
});
