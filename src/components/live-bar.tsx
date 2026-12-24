import { router } from 'expo-router';
import { StyleSheet, Text, View } from 'react-native';
import Svg, { Circle } from 'react-native-svg';

import { formatCents } from '@/lib/money';
import { formatClock, ORDER_PROGRESS } from '@/lib/orders';
import { formatPickup } from '@/lib/schedule';
import { colors, fonts, radius, shadow } from '@/theme';
import type { Order, OrderStatus, Restaurant } from '@/types';

import { Icon } from './icon';
import { Glass } from './material';
import { PressableScale, SpringIn } from './motion';
import { RestaurantCover } from './restaurant-card';

/** What the kitchen is doing, after its name: "Susie's Sweets is baking it now". */
const DOING: Partial<Record<OrderStatus, string>> = {
  accepted: 'has your order',
  preparing: 'is making it now',
  ready: 'has it waiting for you',
};

/** How far along an order is, as a ring. */
function ProgressRing({ status }: { status: OrderStatus }) {
  const size = 34;
  const r = 14;
  const around = 2 * Math.PI * r;
  const done = (ORDER_PROGRESS.indexOf(status) + 1) / ORDER_PROGRESS.length;
  return (
    <Svg width={size} height={size}>
      <Circle cx={size / 2} cy={size / 2} r={r} stroke={colors.veilStrong} strokeWidth={3} fill="none" />
      <Circle
        cx={size / 2}
        cy={size / 2}
        r={r}
        stroke={colors.gold}
        strokeWidth={3}
        strokeLinecap="round"
        fill="none"
        strokeDasharray={`${around * done} ${around}`}
        transform={`rotate(-90 ${size / 2} ${size / 2})`}
      />
    </Svg>
  );
}

/** The order on its way, floating above the tab bar while you browse. */
export function LiveOrderBar({ order, restaurant }: { order: Order; restaurant?: Restaurant }) {
  // The time leads, since that's what people check; the kitchen's name can shorten if it must.
  const title =
    order.status === 'placed'
      ? 'Waiting for the kitchen'
      : order.status === 'ready'
        ? 'Ready for pickup'
        : order.scheduledFor
          ? formatPickup(order.scheduledFor, order.pickupBy, new Date())
          : `Ready about ${formatClock(order.estimatedReadyAt)}`;
  const line = [order.restaurantName, DOING[order.status]].filter(Boolean).join(' ');
  return (
    <SpringIn from={0.94} style={styles.lift}>
      <PressableScale
        accessibilityRole="button"
        accessibilityLabel={`${title}. ${line}. Track your order`}
        onPress={() => router.push({ pathname: '/order/[id]', params: { id: order.id } })}>
        <Glass style={styles.bar} round={radius.lg} intensity={50}>
          {restaurant ? (
            <RestaurantCover restaurant={restaurant} style={styles.thumb} monogramSize={24} size="thumb" />
          ) : null}
          <View style={{ flex: 1, gap: 1 }}>
            <Text style={styles.title} numberOfLines={1} maxFontSizeMultiplier={1.2}>
              {title}
            </Text>
            <Text style={styles.line} numberOfLines={1} maxFontSizeMultiplier={1.2}>
              {line}
            </Text>
          </View>
          <ProgressRing status={order.status} />
        </Glass>
      </PressableScale>
    </SpringIn>
  );
}

/** What's in the cart, floating above the tab bar while you browse. */
export function CartBar({ count, totalCents, kitchen, onPress }: { count: number; totalCents: number; kitchen: string; onPress: () => void }) {
  return (
    <SpringIn from={0.94} style={styles.lift}>
      <PressableScale
        accessibilityRole="button"
        accessibilityLabel={`View cart: ${count} ${count === 1 ? 'item' : 'items'} from ${kitchen}, ${formatCents(totalCents)}`}
        onPress={onPress}
        style={styles.cart}>
        <View style={styles.count}>
          <Text style={styles.countText} maxFontSizeMultiplier={1.1}>
            {count}
          </Text>
        </View>
        <View style={{ flex: 1 }}>
          <Text style={styles.cartTitle} maxFontSizeMultiplier={1.2}>
            View cart
          </Text>
          <Text style={styles.cartKitchen} numberOfLines={1} maxFontSizeMultiplier={1.2}>
            {kitchen}
          </Text>
        </View>
        <Text style={styles.cartTotal} maxFontSizeMultiplier={1.2}>
          {formatCents(totalCents)}
        </Text>
        <Icon name="arrow-right" size={18} color={colors.ink} />
      </PressableScale>
    </SpringIn>
  );
}

const styles = StyleSheet.create({
  lift: { ...shadow, borderRadius: radius.lg },
  bar: { flexDirection: 'row', alignItems: 'center', gap: 12, padding: 9, paddingRight: 14, overflow: 'hidden' },
  thumb: { width: 44, height: 44, borderRadius: 15, overflow: 'hidden' },
  title: { fontFamily: fonts.semibold, fontSize: 16, letterSpacing: -0.3, color: colors.ivory, fontVariant: ['tabular-nums'] },
  line: { fontFamily: fonts.medium, fontSize: 13, color: colors.textMuted, fontVariant: ['tabular-nums'] },
  cart: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    minHeight: 60,
    paddingLeft: 12,
    paddingRight: 18,
    borderRadius: radius.lg,
    backgroundColor: colors.ivory,
  },
  count: { minWidth: 36, height: 36, borderRadius: 13, paddingHorizontal: 8, alignItems: 'center', justifyContent: 'center', backgroundColor: colors.ink },
  countText: { fontFamily: fonts.bold, fontSize: 15, color: colors.ivory, fontVariant: ['tabular-nums'] },
  cartTitle: { fontFamily: fonts.semibold, fontSize: 16, letterSpacing: -0.3, color: colors.ink },
  cartKitchen: { fontFamily: fonts.medium, fontSize: 13, color: colors.inkMuted },
  cartTotal: { fontFamily: fonts.semibold, fontSize: 16, color: colors.ink, fontVariant: ['tabular-nums'] },
});
